import { CompanySettingsForm } from '@/components/companies/settings-form';
import { usePreferences } from '@/lib/preferences';

export function CompanySettingsPage() {
  const { t } = usePreferences();

  return (
    <>
      <h1 className="dashboard-page-title">{t('companySettings')}</h1>
      <CompanySettingsForm />
    </>
  );
}
