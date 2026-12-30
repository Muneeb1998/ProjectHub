import { RolePermissionsSettings } from '@/components/roles/role-permissions-settings';
import { usePreferences } from '@/lib/preferences';

export function CompanyPermissionsPage() {
  const { t } = usePreferences();

  return (
    <>
      <h1 className="dashboard-page-title">{t('rolePermissionsTitle')}</h1>
      <RolePermissionsSettings />
    </>
  );
}
