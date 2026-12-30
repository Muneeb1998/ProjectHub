import { useState } from 'react';
import { Check, Loader2, LogOut, Mail, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/auth/notice';
import { api, ApiError, refreshCsrf, type User } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function EmailVerificationPendingPage({
  user,
  onUser,
  onLogout,
}: {
  user: User;
  onUser: (u: User) => void;
  onLogout: () => void;
}) {
  const { t, language, theme } = usePreferences();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function action(kind: 'logout' | 'resend-verification' | 'preferences') {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (kind === 'preferences') {
        const r = await api<{ user: User }>('preferences', 'PATCH', { language, theme });
        onUser(r.user);
        setNotice('profileSaved');
      } else {
        await api(kind, 'POST');
        if (kind === 'logout') {
          onLogout();
          await refreshCsrf();
        } else setNotice('sent');
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.code : 'networkError');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-form-wrap verification-pending-page">
      <div className="signed-in-chip">
        <span />
        <span>
          {t('signedIn')} {user.name}
        </span>
      </div>
      <div className="form-symbol">
        <span>{user.emailVerifiedAt ? <Check size={23} /> : <Mail size={23} />}</span>
      </div>
      <h2 className="form-title">{t(user.emailVerifiedAt ? 'readyTitle' : 'checkInbox')}</h2>
      <p className="form-subtitle">{t(user.emailVerifiedAt ? 'readyText' : 'checkInboxText')}</p>
      <div className="account-email">
        <Mail size={16} />
        {user.email}
      </div>
      {notice && <Notice message={t(notice)} />} {error && <Notice message={t(error)} error />}
      {!user.emailVerifiedAt && (
        <Button
          className="w-full"
          disabled={busy}
          onClick={() => void action('resend-verification')}
        >
          {busy && <Loader2 className="animate-spin" size={16} />} {t('resend')}
        </Button>
      )}
      {user.emailVerifiedAt && (
        <div className="next-feature">
          <div className="next-icon">
            <Sparkles size={17} />
          </div>
          <div>
            <h3>{t('nextTitle')}</h3>
            <p>{t('nextText')}</p>
          </div>
        </div>
      )}
      <div className="profile-settings">
        <h3>{t('preferences')}</h3>
        <p>{t('preferencesText')}</p>
        <Button
          variant="outline"
          className="w-full"
          disabled={busy || (language === user.language && theme === user.theme)}
          onClick={() => void action('preferences')}
        >
          {t('preferences')}
          <Check size={14} />
        </Button>
      </div>
      <Button
        variant="ghost"
        className="w-full logout-button"
        disabled={busy}
        onClick={() => void action('logout')}
      >
        <LogOut size={15} />
        {t('logout')}
      </Button>
    </div>
  );
}
