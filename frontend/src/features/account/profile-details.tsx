import { useState, type FormEvent } from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Notice } from '@/features/auth/notice';
import { ApiError, api, type User } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

function nameParts(user: User) {
  const words = user.name.trim().split(/\s+/);
  return {
    firstName: user.firstName ?? words[0] ?? '',
    lastName: user.lastName ?? words.slice(1).join(' '),
  };
}

function initialsFor(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase())
    .join('');
}

export function ProfileDetails({ user, onUser }: { user: User; onUser: (user: User) => void }) {
  const { t } = usePreferences();
  const initial = nameParts(user);
  const [firstName, setFirstName] = useState(initial.firstName);
  const [lastName, setLastName] = useState(initial.lastName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const result = await api<{ user: User }>('profile', 'PATCH', { firstName, lastName });
      onUser(result.user);
      setFirstName(result.user.firstName ?? firstName.trim());
      setLastName(result.user.lastName ?? lastName.trim());
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.code : 'networkError');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-profile-layout" aria-label={t('profile')}>
      <header className="account-profile-summary">
        <div className="account-profile-avatar" aria-hidden="true">
          {initialsFor(user.name) || 'U'}
        </div>
        <h2>{t('profileDetails')}</h2>
        <p>{t('profileDetailsIntro')}</p>
      </header>
      <div className="account-profile-card">
        {saved && (
          <div className="account-profile-notice">
            <Notice message={t('profileSaved')} />
          </div>
        )}
        {error && (
          <div className="account-profile-notice">
            <Notice message={t(error)} error />
          </div>
        )}
        <form className="account-profile-edit-form" onSubmit={submit} aria-busy={busy}>
          <div className="field-group">
            <Label htmlFor="profile-first-name">{t('firstName')}</Label>
            <Input
              id="profile-first-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              maxLength={100}
              required
            />
          </div>
          <div className="field-group">
            <Label htmlFor="profile-last-name">{t('lastName')}</Label>
            <Input
              id="profile-last-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              maxLength={100}
              required
            />
          </div>
          <div className="field-group account-profile-email-field">
            <Label htmlFor="profile-email">{t('email')}</Label>
            <Input id="profile-email" value={user.email} type="email" readOnly />
            <p className="field-hint">{t('profileEmailReadOnly')}</p>
          </div>
          <div className="account-profile-edit-actions">
            <Button type="submit" className="account-profile-submit" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />}
              {t(busy ? 'pending' : 'saveChanges')}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
