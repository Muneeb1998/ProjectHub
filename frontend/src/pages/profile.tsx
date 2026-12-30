import { ProfileDetails } from '@/components/account/profile-details';
import type { User } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function ProfilePage({
  user,
  onUser,
}: {
  user: User;
  onUser: (user: User) => void;
}) {
  const { t } = usePreferences();

  return (
    <>
      <h1 className="dashboard-page-title">{t('profile')}</h1>
      <div className="profile-page-content">
        <ProfileDetails user={user} onUser={onUser} />
      </div>
    </>
  );
}
