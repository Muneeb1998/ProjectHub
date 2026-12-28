import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/features/auth/notice';
import { getActiveAccessContext } from '@/lib/access-control.api';
import type { CompanySettings } from '@/features/companies/company-settings.api';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

type AccessControl = {
  company: CompanySettings;
  role: string;
  permissions: readonly string[];
  can: (permission: string) => boolean;
  canAny: (permissions: readonly string[]) => boolean;
  canAll: (permissions: readonly string[]) => boolean;
  setCompany: (company: CompanySettings) => void;
};

const AccessControlContext = createContext<AccessControl | null>(null);

export function useAccessControl() {
  const context = useContext(AccessControlContext);
  if (!context) throw new Error('useAccessControl must be used inside AccessControlProvider');
  return context;
}

export function AccessControlProvider({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  const [access, setAccess] = useState<Omit<
    AccessControl,
    'can' | 'canAny' | 'canAll' | 'setCompany'
  > | null>(null);
  const [failure, setFailure] = useState<{ code: string; status: number } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setFailure(null);
    void getActiveAccessContext()
      .then((result) => {
        if (active) setAccess(result);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setFailure({
          code: cause instanceof ApiError ? cause.code : 'networkError',
          status: cause instanceof ApiError ? cause.status : 0,
        });
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const setCompany = useCallback((company: CompanySettings) => {
    setAccess((current) => (current ? { ...current, company } : current));
  }, []);

  const can = useCallback(
    (permission: string) =>
      access?.role === 'OWNER' || access?.permissions.includes(permission) === true,
    [access],
  );
  const canAny = useCallback((permissions: readonly string[]) => permissions.some(can), [can]);
  const canAll = useCallback((permissions: readonly string[]) => permissions.every(can), [can]);
  const value = useMemo(
    () => (access ? { ...access, can, canAny, canAll, setCompany } : null),
    [access, can, canAny, canAll, setCompany],
  );

  if (failure?.code === 'company.required') return <Navigate to="/company/setup" replace />;
  if (failure?.status === 401) return <Navigate to="/login" replace />;

  if (!value) {
    if (failure) {
      return (
        <div className="flex items-center gap-3" role="alert">
          <Notice message={t(failure.code)} error />
          <Button onClick={() => setRetry((current) => current + 1)}>{t('continue')}</Button>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 text-muted-foreground" role="status">
        <Loader2 className="animate-spin" />
        <p>{t('pending')}</p>
      </div>
    );
  }

  return <AccessControlContext.Provider value={value}>{children}</AccessControlContext.Provider>;
}
