import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthForm } from '@/features/auth/auth-form';
import { api, type User } from '@/lib/api';
import { LoginPage } from '@/pages/login-page';
import { RegisterPage } from '@/pages/register-page';
import { VerifyEmailPage } from '@/pages/verify-email-page';
import { WorkspacePage } from '@/pages/workspace-page';

type AppRoutesProps = {
  user: User | null;
  onUser: (user: User) => void;
  onLogout: () => void;
};

export function AppRoutes({ user, onUser, onLogout }: AppRoutesProps) {
  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/workspace" replace /> : <LoginPage onUser={onUser} />}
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
                onUser((await api<{ user: User }>('me')).user);
              } catch {
                // Verification can happen without an active session.
              }
            }}
          />
        }
      />
      <Route
        path="/workspace"
        element={
          user ? (
            <WorkspacePage user={user} onUser={onUser} onLogout={onLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to={user ? '/workspace' : '/login'} replace />} />
    </Routes>
  );
}
