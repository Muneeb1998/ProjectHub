import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthLayout } from '@/layouts/auth';
import { AuthForm } from '@/components/auth/auth-form';
import { api, apiRequest, type User } from '@/lib/api';
import { LoginPage } from '@/pages/auth/login';
import { RegisterPage } from '@/pages/auth/register';
import { VerifyEmailPage } from '@/pages/verify-email';
import { EmailVerificationPendingPage } from '@/pages/email-verification-pending';
import { AppLayout } from '@/AppLayout';
import { Dashboard } from '@/pages/dashboard';
import { CompanySetupPage } from '@/pages/company/create';
import { CompanySettingsPage } from '@/pages/company/settings';
import { CompanyInvitationsPage } from '@/pages/company/invitations';
import { CompanyMembersPage } from '@/pages/company/members';
import { CompanyPermissionsPage } from '@/pages/company/permissions';
import { ProfilePage } from '@/pages/profile';
import { AcceptInvitationPage } from '@/pages/accept-invitation';
import { AccessControlProvider, useAccessControl } from '@/contexts/access-control.context';

type AppRoutesProps = {
  user: User | null;
  onUser: (user: User) => void;
  onLogout: () => void;
};

function AuthRouteLayout() {
  return (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  );
}

function RequireUser({ user }: Pick<AppRoutesProps, 'user'>) {
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function RequireVerifiedUser({ user }: Pick<AppRoutesProps, 'user'>) {
  if (!user) return <Navigate to="/login" replace />;
  return user.emailVerifiedAt ? <Outlet /> : <Navigate to="/verify-email" replace />;
}

function RequireInvitationAccount({ user }: Pick<AppRoutesProps, 'user'>) {
  const location = useLocation();
  if (!user) {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  if (!user.emailVerifiedAt) return <Navigate to="/verify-email" replace />;
  return <Outlet />;
}

function AccessControlLayout() {
  return (
    <AccessControlProvider>
      <Outlet />
    </AccessControlProvider>
  );
}

function RequirePermission({ permission }: { permission: string }) {
  const { can } = useAccessControl();
  return can(permission) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

export function AppRoutes({ user, onUser, onLogout }: AppRoutesProps) {
  return (
    <Routes>
      <Route element={<RequireInvitationAccount user={user} />}>
        <Route path="/accept-invitation/:token" element={<AcceptInvitationPage />} />
      </Route>
      <Route element={<AuthRouteLayout />}>
        <Route
          path="/"
          element={
            <Navigate
              to={!user ? '/login' : user.emailVerifiedAt ? '/dashboard' : '/verify-email'}
              replace
            />
          }
        />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to={user.emailVerifiedAt ? '/dashboard' : '/verify-email'} replace />
            ) : (
              <LoginPage onUser={onUser} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? <Navigate to="/verify-email" replace /> : <RegisterPage onUser={onUser} />
          }
        />
        <Route path="/forgot-password" element={<AuthForm kind="forgot" onUser={onUser} />} />
        <Route
          path="/reset-password"
          element={<AuthForm kind="reset" onUser={onUser} onReset={onLogout} />}
        />
        <Route
          path="/verify-email/:token"
          element={
            <VerifyEmailPage
              onRefresh={async () => {
                try {
                  const refreshedUser = (await api<{ user: User }>('me')).user;
                  onUser(refreshedUser);
                  if (!refreshedUser.emailVerifiedAt) return '/verify-email';
                  const companies = await apiRequest<{ activeCompanyId: string | null }>(
                    'companies',
                  );
                  return companies.activeCompanyId ? '/dashboard' : '/company/setup';
                } catch {
                  // Verification can happen without an active session.
                  return '/login';
                }
              }}
            />
          }
        />
        <Route element={<RequireUser user={user} />}>
          <Route
            path="/verify-email"
            element={
              user?.emailVerifiedAt ? (
                <Navigate to="/dashboard" replace />
              ) : user ? (
                <EmailVerificationPendingPage user={user!} onUser={onUser} onLogout={onLogout} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route element={<RequireVerifiedUser user={user} />}>
            <Route path="/company/setup" element={<CompanySetupPage />} />
          </Route>
        </Route>
      </Route>
      <Route element={<RequireVerifiedUser user={user} />}>
        <Route element={<AccessControlLayout />}>
          <Route element={<AppLayout user={user!} onUser={onUser} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route element={<RequirePermission permission="settings.company.view" />}>
              <Route path="/company/settings" element={<CompanySettingsPage />} />
            </Route>
            <Route
              path="/company/permissions"
              element={<CompanyPermissionsPage />}
            />
            <Route element={<RequirePermission permission="settings.invitations.view" />}>
              <Route path="/company/invitations" element={<CompanyInvitationsPage />} />
            </Route>
            <Route element={<RequirePermission permission="settings.members.view" />}>
              <Route path="/company/members" element={<CompanyMembersPage />} />
            </Route>
            <Route path="/profile" element={<ProfilePage user={user!} onUser={onUser} />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
