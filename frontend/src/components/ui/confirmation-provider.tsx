import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import { usePreferences } from '@/lib/preferences';

type ConfirmationRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
};

type ConfirmationContextValue = {
  confirm: (request: ConfirmationRequest) => Promise<boolean>;
};

const Context = createContext<ConfirmationContextValue | null>(null);

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resolveRef = useRef<((confirmed: boolean) => void) | null>(null);
  const [request, setRequest] = useState<ConfirmationRequest | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (request && !dialog.open) dialog.showModal();
    if (!request && dialog.open) dialog.close();
  }, [request]);

  const confirm = useCallback((nextRequest: ConfirmationRequest) => {
    resolveRef.current?.(false);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
      setRequest(nextRequest);
    });
  }, []);

  const finish = useCallback((confirmed: boolean) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setRequest(null);
    resolve?.(confirmed);
  }, []);

  return (
    <Context.Provider value={{ confirm }}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-description"
        className="fixed inset-0 m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/60"
        onCancel={(event) => {
          event.preventDefault();
          finish(false);
        }}
        onClose={() => finish(false)}
      >
        {request && (
          <div className="grid gap-5 p-6">
            <div className="grid gap-2">
              <h2 id="confirmation-dialog-title" className="text-lg font-semibold">
                {request.title}
              </h2>
              <p id="confirmation-dialog-description" className="text-sm text-muted-foreground">
                {request.description}
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => finish(false)}>
                {request.cancelLabel || t('cancel')}
              </Button>
              <Button type="button" variant="destructive" onClick={() => finish(true)}>
                {request.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </Context.Provider>
  );
}

export function useConfirmation() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing confirmation provider');
  return value;
}
