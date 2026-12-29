import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

type Toast = {
  id: number;
  message: string;
  variant: 'error' | 'success';
};

type ToastContextValue = {
  error: (message: string) => void;
  success: (message: string) => void;
};

const Context = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  const [toast, setToast] = useState<Toast | null>(null);
  const [closing, setClosing] = useState(false);
  const nextId = useRef(0);

  const showToast = useCallback((message: string, variant: Toast['variant']) => {
    nextId.current += 1;
    setClosing(false);
    setToast({ id: nextId.current, message, variant });
  }, []);
  const error = useCallback((message: string) => showToast(message, 'error'), [showToast]);
  const success = useCallback((message: string) => showToast(message, 'success'), [showToast]);

  useEffect(() => {
    if (!toast) return;
    let removeTimer: number | undefined;
    const timer = window.setTimeout(() => {
      setClosing(true);
      removeTimer = window.setTimeout(() => {
        setToast((current) => (current?.id === toast.id ? null : current));
      }, 180);
    }, 6000);
    return () => {
      window.clearTimeout(timer);
      if (removeTimer) window.clearTimeout(removeTimer);
    };
  }, [toast]);

  function dismiss() {
    if (!toast || closing) return;
    const dismissedId = toast.id;
    setClosing(true);
    window.setTimeout(() => {
      setToast((current) => (current?.id === dismissedId ? null : current));
    }, 180);
  }

  return (
    <Context.Provider value={{ error, success }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-[max(16px,env(safe-area-inset-top))] z-[1000] mx-auto w-[min(420px,calc(100vw-32px))] max-sm:top-[max(12px,env(safe-area-inset-top))] max-sm:w-[min(420px,calc(100vw-24px))]">
        {toast && (
          <div
            key={toast.id}
            className={`pointer-events-auto flex w-full items-start gap-[11px] rounded-xl border px-[13px] py-[14px] shadow-[0_16px_40px_-22px_rgb(0_0_0_/_48%)] ${toast.variant === 'error' ? 'border-destructive/25 bg-card text-card-foreground' : 'border-[color-mix(in_srgb,var(--success-fg)_20%,transparent)] bg-[var(--success-bg)] text-[var(--success-fg)]'} ${closing ? 'pointer-events-none animate-[toast-exit_160ms_ease-in_both]' : 'animate-[toast-enter_180ms_cubic-bezier(0.2,0.8,0.2,1)_both]'}`}
            role={toast.variant === 'error' ? 'alert' : 'status'}
          >
            {toast.variant === 'error' ? (
              <CircleAlert
                className="mt-px shrink-0 text-destructive"
                size={18}
                aria-hidden="true"
              />
            ) : (
              <CircleCheck className="mt-px shrink-0" size={18} aria-hidden="true" />
            )}
            <p className="m-0 flex-1 text-[13px] leading-[1.55]">{toast.message}</p>
            <button
              type="button"
              className="-mr-[3px] -mt-1 -mb-1 grid size-[26px] shrink-0 place-items-center rounded-[7px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t('dismissToast')}
              onClick={dismiss}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}

export function useToast() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing toast provider');
  return value;
}
