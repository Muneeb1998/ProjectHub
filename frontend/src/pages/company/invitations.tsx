import { useAccessControl } from '@/contexts/access-control.context';
import { CompanyInvitations } from '@/components/companies/invitations';
import { usePreferences } from '@/lib/preferences';

export function CompanyInvitationsPage() {
  const { can } = useAccessControl();
  const { t } = usePreferences();

  return (
    <>
      <h1 className="dashboard-page-title">{t('invitations')}</h1>
      <CompanyInvitations
        canCreate={can('settings.invitations.create')}
        canResend={can('settings.invitations.resend')}
        canRevoke={can('settings.invitations.revoke')}
      />
    </>
  );
}
