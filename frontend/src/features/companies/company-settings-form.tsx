import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Notice } from '@/features/auth/notice';
import { getActiveCompanySettings, updateActiveCompanySettings } from './company-settings.api';
import type { CompanySettings } from './company-settings.api';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { useAccessControl } from '@/contexts/access-control.context';

const emptySettings: CompanySettings = {
  name: '',
  businessEmail: null,
  website: null,
  description: null,
};

export function CompanySettingsForm() {
  const { t } = usePreferences();
  const { can } = useAccessControl();
  const canEdit = can('settings.company.update');
  const [settings, setSettings] = useState<CompanySettings>(emptySettings);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    void getActiveCompanySettings()
      .then((activeSettings) => {
        if (active) setSettings(activeSettings);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof ApiError ? cause.code : 'networkError');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const updatedCompany = await updateActiveCompanySettings(settings);
      setSettings(updatedCompany);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.code : 'networkError');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="company-settings-content" aria-label={t('companySettings')}>
      <div className="company-settings-summary">
        <span className="company-settings-icon" aria-hidden="true">
          <Building2 size={18} />
        </span>
        <div>
          <h2>{t('companyProfile')}</h2>
          <p>{t(canEdit ? 'companySettingsIntro' : 'companySettingsViewIntro')}</p>
        </div>
      </div>
      <div className="company-settings-card">
        {loading ? (
          <div className="space-y-5 p-6" role="status" aria-busy="true">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : loadError ? (
          <div className="company-settings-notice">
            <Notice message={t(loadError)} error />
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => setRetry((value) => value + 1)}
            >
              {t('retry')}
            </Button>
          </div>
        ) : (
          <>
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
                <Notice message={t('companySettingsReadOnly')} />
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
          </>
        )}
      </div>
    </section>
  );
}
