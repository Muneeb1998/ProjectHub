import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '@/components/auth-layout';
import { AuthForm } from '@/features/auth/auth-form';
import { api, apiRequest, type User } from '@/lib/api';
import { LoginPage } from '@/pages/login-page';
import { RegisterPage } from '@/pages/register-page';
import { VerifyEmailPage } from '@/pages/verify-email-page';
import { WorkspacePage } from '@/pages/workspace-page';
import { DashboardPage } from '@/pages/dashboard-page';
import { CompanySetupPage } from '@/pages/company-setup-page';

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
  return user.emailVerifiedAt ? <Outlet /> : <Navigate to="/workspace" replace />;
}

export function AppRoutes({ user, onUser, onLogout }: AppRoutesProps) {
  return (
    <Routes>
      <Route element={<AuthRouteLayout />}>
        <Route
          path="/"
          element={
            <Navigate
              to={!user ? '/login' : user.emailVerifiedAt ? '/dashboard' : '/workspace'}
              replace
            />
          }
        />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to={user.emailVerifiedAt ? '/dashboard' : '/workspace'} replace />
            ) : (
              <LoginPage onUser={onUser} />
            )
          }
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/workspace" replace /> : <RegisterPage onUser={onUser} />}
        />
        <Route path="/forgot-password" element={<AuthForm kind="forgot" onUser={onUser} />} />
        <Route
          path="/reset-password"
          element={<AuthForm kind="reset" onUser={onUser} onReset={onLogout} />}
        />
        <Route
          path="/verify-email/:token?"
          element={
            <VerifyEmailPage
              onRefresh={async () => {
                try {
                  const refreshedUser = (await api<{ user: User }>('me')).user;
                  onUser(refreshedUser);
                  if (!refreshedUser.emailVerifiedAt) return '/workspace';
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
            path="/workspace"
            element={<WorkspacePage user={user!} onUser={onUser} onLogout={onLogout} />}
          />
          <Route element={<RequireVerifiedUser user={user} />}>
            <Route path="/company/setup" element={<CompanySetupPage />} />
          </Route>
        </Route>
      </Route>
      <Route element={<RequireVerifiedUser user={user} />}>
        <Route path="/dashboard" element={<DashboardPage user={user!} onUser={onUser} />} />
        <Route
          path="/company/settings"
          element={<DashboardPage user={user!} onUser={onUser} view="company-settings" />}
        />
        <Route
          path="/profile"
          element={<DashboardPage user={user!} onUser={onUser} view="profile" />}
        />
      </Route>
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
