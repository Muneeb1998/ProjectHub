import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Notice } from '@/features/auth/notice';
import { api, apiRequest, ApiError, type User } from '@/lib/api';
import { safeReturnTo } from '@/lib/navigation';
import { usePreferences } from '@/lib/preferences';
import { useToast } from '@/components/ui/toast-provider';

export function AuthForm({
  kind,
  onUser,
  onReset,
}: {
  kind: 'login' | 'register' | 'forgot' | 'reset';
  onUser: (u: User) => void;
  onReset?: () => void;
}) {
  const { t, language, theme } = usePreferences();
  const toast = useToast();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = safeReturnTo(params.get('returnTo'));
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId, setRequestId] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const register = kind === 'register';
  const passwordForm = kind === 'login' || register || kind === 'reset';
  useEffect(() => {
    setError('');
    setFields({});
    setSuccess(false);
    setShow(false);
  }, [location.pathname]);
  const title =
    kind === 'login'
      ? 'welcome'
      : register
        ? 'registerTitle'
        : kind === 'forgot'
          ? 'forgotTitle'
          : 'resetTitle';
  const subtitle =
    kind === 'login'
      ? 'welcomeText'
      : register
        ? 'registerText'
        : kind === 'forgot'
          ? 'forgotText'
          : 'resetText';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setRequestId('');
    setFields({});
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') || '');
    if ((register || kind === 'reset') && password !== form.get('confirm')) {
      setFields({ confirm: 'mismatch' });
      return;
    }
    setBusy(true);
    try {
      if (kind === 'forgot') {
        await api('forgot-password', 'POST', { email: form.get('email') });
        setSuccess(true);
      } else if (kind === 'reset') {
        await api('reset-password', 'POST', { token: params.get('token') || '', password });
        onReset?.();
        setSuccess(true);
      } else {
        const result = await api<{ user: User }>(kind, 'POST', {
          email: form.get('email'),
          password,
          ...(register
            ? { firstName: form.get('firstName'), lastName: form.get('lastName'), language, theme }
            : {}),
        });
        onUser(result.user);
        if (register || !result.user.emailVerifiedAt) {
          navigate('/verify-email');
        } else if (returnTo) {
          navigate(returnTo);
        } else {
          const companies = await apiRequest<{ activeCompanyId: string | null }>('companies');
          navigate(companies.activeCompanyId ? '/dashboard' : '/company/setup');
        }
      }
    } catch (e) {
      if (e instanceof ApiError) {
        if (kind === 'login' && e.status === 401) {
          toast.error(t(e.code));
          return;
        }
        setError(e.code);
        setFields(e.fields);
        setRequestId(e.status >= 500 ? e.requestId || '' : '');
      } else setError('networkError');
    } finally {
      setBusy(false);
    }
  }
  const invalid = (name: string) => !!fields[name];
  return (
    <div className="auth-form-wrap" key={kind}>
      <div className="form-symbol">
        <span>
          {kind === 'login' ? (
            <LockKeyhole size={21} />
          ) : register ? (
            <Sparkles size={21} />
          ) : (
            <Mail size={21} />
          )}
        </span>
      </div>
      <h2 className="form-title">{t(title)}</h2>
      <p className="form-subtitle">{t(subtitle)}</p>
      {success ? (
        <div className="success-block">
          <Notice message={t(kind === 'forgot' ? 'resetSent' : 'resetSuccess')} />
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">
              <ArrowLeft size={16} />
              {t('backLogin')}
            </Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="auth-form" aria-busy={busy}>
          {error && (
            <div>
              <Notice message={t(error)} error />
              {requestId && (
                <p className="field-hint">
                  {t('requestReference')}: <code>{requestId}</code>
                </p>
              )}
            </div>
          )}
          {register && (
            <div className="name-fields">
              {(['firstName', 'lastName'] as const).map((field) => (
                <div className="field-group" key={field}>
                  <Label htmlFor={field}>{t(field)}</Label>
                  <Input
                    autoComplete={field === 'firstName' ? 'given-name' : 'family-name'}
                    id={field}
                    name={field}
                    placeholder={t(`${field}Placeholder`)}
                    minLength={1}
                    maxLength={100}
                    required
                    aria-invalid={invalid(field)}
                    aria-describedby={invalid(field) ? `${field}-error` : undefined}
                  />
                  {fields[field] && (
                    <p className="field-error" id={`${field}-error`}>
                      {t(fields[field])}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
          {kind !== 'reset' && (
            <div className="field-group">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                autoComplete="email"
                type="email"
                id="email"
                name="email"
                placeholder={t('emailPlaceholder')}
                maxLength={191}
                required
                aria-invalid={invalid('email')}
                aria-describedby={invalid('email') ? 'email-error' : undefined}
              />
              {fields.email && (
                <p className="field-error" id="email-error">
                  {t(fields.email)}
                </p>
              )}
            </div>
          )}
          {passwordForm && (
            <div className="field-group">
              <div className="field-heading">
                <Label htmlFor="password">{t('password')}</Label>
                {kind === 'login' && (
                  <Link to="/forgot-password" className="text-link forgot-link">
                    {t('forgotLink')}
                  </Link>
                )}
              </div>
              <div className="password-input">
                <Input
                  autoComplete={kind === 'login' ? 'current-password' : 'new-password'}
                  type={show ? 'text' : 'password'}
                  id="password"
                  name="password"
                  placeholder="••••••••••••"
                  required
                  minLength={kind === 'login' ? 1 : 12}
                  maxLength={128}
                  aria-invalid={invalid('password')}
                  aria-describedby={
                    invalid('password')
                      ? 'password-error'
                      : register || kind === 'reset'
                        ? 'password-hint'
                        : undefined
                  }
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShow(!show)}
                  aria-label={t(show ? 'hide' : 'show')}
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fields.password ? (
                <p className="field-error" id="password-error">
                  {t(fields.password)}
                </p>
              ) : (
                (register || kind === 'reset') && (
                  <p className="field-hint" id="password-hint">
                    {t('passwordHint')}
                  </p>
                )
              )}
            </div>
          )}
          {(register || kind === 'reset') && (
            <div className="field-group">
              <Label htmlFor="confirm">{t('confirm')}</Label>
              <Input
                autoComplete="new-password"
                type={show ? 'text' : 'password'}
                id="confirm"
                name="confirm"
                placeholder="••••••••••••"
                required
                minLength={12}
                maxLength={128}
                aria-invalid={invalid('confirm')}
                aria-describedby={invalid('confirm') ? 'confirm-error' : undefined}
              />
              {fields.confirm && (
                <p className="field-error" id="confirm-error">
                  {t(fields.confirm)}
                </p>
              )}
            </div>
          )}
          <Button type="submit" className="submit-button" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" size={17} /> : null}
            {t(
              busy
                ? 'pending'
                : kind === 'login'
                  ? 'login'
                  : register
                    ? 'register'
                    : kind === 'forgot'
                      ? 'sendReset'
                      : 'savePassword',
            )}
            {!busy && <ArrowRight size={17} />}
          </Button>
        </form>
      )}
      {kind === 'login' || register ? (
        <p className="auth-switch">
          {t(register ? 'hasAccount' : 'noAccount')}{' '}
          <Link
            to={
              returnTo
                ? `${register ? '/login' : '/register'}?returnTo=${encodeURIComponent(returnTo)}`
                : register
                  ? '/login'
                  : '/register'
            }
            className="text-link"
          >
            {t(register ? 'login' : 'register')}
            <ArrowUpRightSmall />
          </Link>
        </p>
      ) : (
        <Link to="/login" className="back-link">
          <ArrowLeft size={14} />
          {t('backLogin')}
        </Link>
      )}
      <div className="form-trust">
        <ShieldCheck size={14} />
        <span>{t('secure')}</span>
        <i />
        <span>ProjectHub</span>
      </div>
    </div>
  );
}
function ArrowUpRightSmall() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 12 12 4M4 4h8v8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
