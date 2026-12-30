import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/auth/notice';
import { api, ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function VerifyEmailPage({ onRefresh }: { onRefresh: () => Promise<string> }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const { token: pathToken } = useParams();
  const [params] = useSearchParams();
  // Previously sent query-string links remain usable until they expire.
  const token = pathToken || params.get('token') || '';
  const refresh = useRef(onRefresh);
  refresh.current = onRefresh;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'pending' | 'done' | 'error'>('pending');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setState('pending');
    setError('');
    void api('verify-email', 'POST', { token })
      .then(async () => {
        const destination = await refresh.current();
        if (active) navigate(destination, { replace: true });
      })
      .catch((e) => {
        if (active) {
          setError(e instanceof ApiError ? e.code : 'networkError');
          setState('error');
        }
      });
    return () => {
      active = false;
    };
  }, [token, attempt, navigate]);
  return (
    <div className="auth-form-wrap">
      <div className="form-symbol">
        <span>
          {state === 'pending' ? (
            <Loader2 className="animate-spin" size={23} />
          ) : state === 'done' ? (
            <CheckCircle2 size={23} />
          ) : (
            <Mail size={23} />
          )}
        </span>
      </div>
      <h2 className="form-title">{t('verifyTitle')}</h2>
      <p className="form-subtitle">{t('verifyText')}</p>
      {state === 'pending' && (
        <p role="status" className="verification-pending">
          {t('verifying')}
        </p>
      )}
      {state === 'error' && (
        <>
          <Notice message={t(error)} error />
          {error !== 'auth.invalidToken' && error !== 'validation.failed' && (
            <Button onClick={() => setAttempt((value) => value + 1)} className="w-full">
              {t('retry')}
            </Button>
          )}
        </>
      )}
      {state === 'done' && (
        <>
          <Notice message={t('verified')} />
          <Button asChild className="w-full">
            <Link to="/verify-email">
              {t('continue')}
              <ArrowRight size={16} />
            </Link>
          </Button>
        </>
      )}
      {state !== 'pending' && (
        <Link className="back-link" to="/verify-email">
          {t('backToVerification')}
          <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}
