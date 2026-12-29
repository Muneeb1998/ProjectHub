import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Mail, ShieldAlert } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Notice } from '@/features/auth/notice';
import { acceptCompanyInvitation } from '@/features/companies/company-invitations.api';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

type PageState = 'pending' | 'unauthorized' | 'invalid' | 'error';

export function AcceptInvitationPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const { token = '' } = useParams();
  const [state, setState] = useState<PageState>('pending');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState('pending');
    setError('');
    void acceptCompanyInvitation(token)
      .then(() => {
        if (active) navigate('/dashboard', { replace: true });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          const returnTo = `${location.pathname}${location.search}`;
          navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
          return;
        }
        if (cause instanceof ApiError && cause.code === 'company.invitationEmailMismatch') {
          setState('unauthorized');
          return;
        }
        if (cause instanceof ApiError && cause.code === 'company.invitationInvalid') {
          setState('invalid');
          return;
        }
        setError(cause instanceof ApiError ? cause.code : 'networkError');
        setState('error');
      });
    return () => {
      active = false;
    };
  }, [attempt, location.pathname, location.search, navigate, token]);

  if (state === 'pending') {
    return (
      <main className="grid min-h-dvh place-items-center bg-background px-6 py-12 text-foreground">
        <section className="w-full max-w-2xl text-center" role="status" aria-busy="true">
          <div className="mx-auto mb-6 grid size-14 place-items-center rounded-2xl border border-border bg-card text-primary">
            <Loader2 className="animate-spin" size={24} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('invitationAccepting')}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{t('pending')}</p>
        </section>
      </main>
    );
  }

  const unauthorized = state === 'unauthorized';
  const invalid = state === 'invalid';
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-2xl text-center" aria-labelledby="invitation-error-title">
        <div className="mx-auto mb-7 grid size-16 place-items-center rounded-2xl border border-border bg-card text-destructive">
          {unauthorized ? <ShieldAlert size={28} /> : <Mail size={26} />}
        </div>
        {unauthorized ? (
          <>
            <h1
              id="invitation-error-title"
              className="text-4xl font-semibold tracking-tight sm:text-5xl"
            >
              401 Unauthorized
            </h1>
            <p className="mt-4 text-lg font-medium text-foreground">
              {t('invitationUnauthorizedTitle')}
            </p>
          </>
        ) : (
          <h1
            id="invitation-error-title"
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            {t(invalid ? 'invitationInvalidTitle' : 'invitationAcceptErrorTitle')}
          </h1>
        )}
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted-foreground">
          {t(
            unauthorized
              ? 'invitationUnauthorizedText'
              : invalid
                ? 'invitationInvalidText'
                : 'invitationAcceptErrorText',
          )}
        </p>
        {state === 'error' && (
          <div className="mx-auto mt-7 max-w-md space-y-4">
            <Notice message={t(error)} error />
            <Button onClick={() => setAttempt((value) => value + 1)}>{t('retry')}</Button>
          </div>
        )}
        {state !== 'error' && (
          <Button asChild className="mt-8 min-w-40">
            <Link to="/">
              <ArrowLeft size={16} />
              {t('backHome')}
            </Link>
          </Button>
        )}
      </section>
    </main>
  );
}
