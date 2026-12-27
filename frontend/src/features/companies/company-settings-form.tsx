import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Notice } from '@/features/auth/notice';
import { getActiveCompanySettings, updateActiveCompanySettings } from './company-settings.api';
import type { CompanySettings } from './company-settings.api';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

const emptySettings: CompanySettings = {
  name: '',
  businessEmail: null,
  website: null,
  description: null,
};

export function CompanySettingsForm() {
  const { t } = usePreferences();
  const [settings, setSettings] = useState<CompanySettings>(emptySettings);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    void getActiveCompanySettings()
      .then(({ company, canEdit }) => {
        if (active) {
          setSettings(company);
          setCanEdit(canEdit);
          setLoaded(true);
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.code : 'networkError');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      setSettings(await updateActiveCompanySettings(settings));
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.code : 'networkError');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="company-settings-content company-settings-state" role="status">
        <Loader2 className="animate-spin" size={18} />
        <span>{t('pending')}</span>
      </div>
    );
  }

  if (!loaded) {
    return (
      <section className="company-settings-content" aria-label={t('companySettings')}>
        <div className="company-settings-state">{error && <Notice message={t(error)} error />}</div>
      </section>
    );
  }

  return (
    <section className="company-settings-content" aria-label={t('companySettings')}>
      <div className="company-settings-summary">
        <span className="company-settings-icon" aria-hidden="true">
          <Building2 size={18} />
        </span>
        <div>
          <h2>{t('companyProfile')}</h2>
          <p>{t('companySettingsIntro')}</p>
        </div>
      </div>
      <div className="company-settings-card">
        {error && (
          <div className="company-settings-notice">
            <Notice message={t(error)} error />
          </div>
        )}
        {saved && (
          <div className="company-settings-notice">
            <Notice message={t('companySettingsSaved')} />
          </div>
        )}
        {!canEdit && (
          <div className="company-settings-notice">
            <Notice message={t('company.settingsForbidden')} error />
          </div>
        )}
        <form className="company-settings-form" onSubmit={submit} aria-busy={busy}>
          <div className="field-group company-settings-field">
            <Label htmlFor="settings-company-name">{t('companyName')}</Label>
            <Input
              id="settings-company-name"
              name="name"
              value={settings.name}
              maxLength={150}
              required
              disabled={!canEdit}
              onChange={(event) => setSettings({ ...settings, name: event.target.value })}
            />
          </div>
          <div className="field-group company-settings-field">
            <Label htmlFor="settings-business-email">{t('businessEmail')}</Label>
            <Input
              id="settings-business-email"
              name="businessEmail"
              type="email"
              value={settings.businessEmail ?? ''}
              maxLength={191}
              disabled={!canEdit}
              onChange={(event) =>
                setSettings({ ...settings, businessEmail: event.target.value || null })
              }
            />
          </div>
          <div className="field-group company-settings-field company-settings-website">
            <Label htmlFor="settings-company-website">{t('companyWebsite')}</Label>
            <Input
              id="settings-company-website"
              name="website"
              type="url"
              value={settings.website ?? ''}
              maxLength={2048}
              placeholder="https://"
              disabled={!canEdit}
              onChange={(event) =>
                setSettings({ ...settings, website: event.target.value || null })
              }
            />
          </div>
          <div className="field-group company-settings-field company-settings-description">
            <Label htmlFor="settings-company-description">{t('companyDescription')}</Label>
            <textarea
              id="settings-company-description"
              name="description"
              value={settings.description ?? ''}
              maxLength={5000}
              className="company-description-input"
              disabled={!canEdit}
              onChange={(event) =>
                setSettings({ ...settings, description: event.target.value || null })
              }
            />
          </div>
          {canEdit && (
            <Button type="submit" className="submit-button" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" size={17} /> : <Save size={17} />}
              {t(busy ? 'pending' : 'saveChanges')}
            </Button>
          )}
        </form>
      </div>
    </section>
  );
}
