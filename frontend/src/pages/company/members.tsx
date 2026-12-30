import { useAccessControl } from '@/contexts/access-control.context';
import { CompanyMembers } from '@/components/companies/members';
import { usePreferences } from '@/lib/preferences';

export function CompanyMembersPage() {
  const { can } = useAccessControl();
  const { t } = usePreferences();

  return (
    <>
      <h1 className="dashboard-page-title">{t('members')}</h1>
      <CompanyMembers canInvite={can('settings.invitations.create')} />
    </>
  );
}
