import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { Notice } from '../auth/notice';
import { getActiveCompanySettings, updateActiveCompanySettings } from './api/settings';
import type { CompanySettings } from './api/settings';
import { getApiErrorCode } from '@/lib/api';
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
        if (active) setLoadError(getApiErrorCode(cause));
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
      setError(getApiErrorCode(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="mx-auto grid min-h-[calc(100dvh-74px)] w-full max-w-[1440px] grid-cols-[minmax(220px,0.72fr)_minmax(0,2fr)] content-center items-start gap-7 px-[38px] py-8 pb-11 max-[800px]:grid-cols-1 max-[800px]:gap-3.5 max-[800px]:px-4 max-[800px]:py-5 max-[800px]:pb-[30px]"
      aria-label={t('companySettings')}
    >
      <div className="flex items-start gap-[13px] px-0.5 py-5 max-[800px]:px-px max-[800px]:pt-1 max-[800px]:pb-2">
        <span
          className="grid size-10 flex-none place-items-center rounded-[10px] border border-primary/15 bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <Building2 size={18} />
        </span>
        <div>
          <h2 className="mb-1.5 mt-px text-[15px] font-semibold tracking-tight">
            {t('companyProfile')}
          </h2>
          <p className="m-0 max-w-[42ch] text-xs leading-relaxed text-muted-foreground">
            {t(canEdit ? 'companySettingsIntro' : 'companySettingsViewIntro')}
          </p>
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-[var(--preview-bg)] shadow-sm">
        {loading ? (
          <LoadingSkeleton type="form" label={t('companySettings')} />
        ) : loadError ? (
          <div className="px-6 pt-4 max-[800px]:px-[17px]">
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
              <div className="px-6 pt-4 max-[800px]:px-[17px]">
                <Notice message={t(error)} error />
              </div>
            )}
            {saved && (
              <div className="px-6 pt-4 max-[800px]:px-[17px]">
                <Notice message={t('companySettingsSaved')} />
              </div>
            )}
            {!canEdit && (
              <div className="px-6 pt-4 max-[800px]:px-[17px]">
                <Notice message={t('companySettingsReadOnly')} />
              </div>
            )}
            <form
              className="grid grid-cols-2 gap-x-[18px] gap-y-[22px] p-6 max-[800px]:grid-cols-1 max-[800px]:gap-y-[18px] max-[800px]:px-[17px] max-[800px]:py-5"
              onSubmit={submit}
              aria-busy={busy}
            >
              <div className="flex flex-col gap-2">
                <Label className="text-[13px] text-foreground" htmlFor="settings-company-name">
                  {t('companyName')}
                </Label>
                <Input
                  id="settings-company-name"
                  name="name"
                  value={settings.name}
                  maxLength={150}
                  className="h-[46px] rounded-[9px] text-sm"
                  required
                  disabled={!canEdit}
                  onChange={(event) => setSettings({ ...settings, name: event.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label className="text-[13px] text-foreground" htmlFor="settings-business-email">
                  {t('businessEmail')}
                </Label>
                <Input
                  id="settings-business-email"
                  name="businessEmail"
                  type="email"
                  value={settings.businessEmail ?? ''}
                  maxLength={191}
                  className="h-[46px] rounded-[9px] text-sm"
                  disabled={!canEdit}
                  onChange={(event) =>
                    setSettings({ ...settings, businessEmail: event.target.value || null })
                  }
                />
              </div>
              <div className="col-span-2 flex flex-col gap-2 max-[800px]:col-span-1">
                <Label className="text-[13px] text-foreground" htmlFor="settings-company-website">
                  {t('companyWebsite')}
                </Label>
                <Input
                  id="settings-company-website"
                  name="website"
                  type="url"
                  value={settings.website ?? ''}
                  maxLength={2048}
                  placeholder="https://"
                  className="h-[46px] rounded-[9px] text-sm"
                  disabled={!canEdit}
                  onChange={(event) =>
                    setSettings({ ...settings, website: event.target.value || null })
                  }
                />
              </div>
              <div className="col-span-2 flex flex-col gap-2 max-[800px]:col-span-1">
                <Label
                  className="text-[13px] text-foreground"
                  htmlFor="settings-company-description"
                >
                  {t('companyDescription')}
                </Label>
                <Textarea
                  id="settings-company-description"
                  name="description"
                  value={settings.description ?? ''}
                  maxLength={5000}
                  className="min-h-[120px] resize-y rounded-[9px] px-3.5 py-3 leading-relaxed disabled:bg-muted disabled:text-muted-foreground"
                  disabled={!canEdit}
                  onChange={(event) =>
                    setSettings({ ...settings, description: event.target.value || null })
                  }
                />
              </div>
              {canEdit && (
                <Button
                  type="submit"
                  className="col-span-2 mt-0 h-11 min-w-[168px] justify-self-end rounded-[9px] px-4 max-[800px]:col-span-1 max-[800px]:w-full"
                  disabled={busy}
                >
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
