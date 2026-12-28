import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthLayout } from '@/components/auth-layout';
import { Notice } from '@/features/auth/notice';
import { api, ApiError, refreshCsrf, type User } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { AppRoutes } from '@/routes/app-routes';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState(false);
  const { setLanguage, setTheme, t } = usePreferences();
  function adoptUser(next: User) {
    setUser(next);
    setLanguage(next.language);
    setTheme(next.theme);
  }
  async function bootstrap() {
    setBootError(false);
    setBooting(true);
    try {
      await refreshCsrf();
      const data = await api<{ user: User }>('me');
      adoptUser(data.user);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) setBootError(true);
    } finally {
      setBooting(false);
    }
  }
  useEffect(() => {
    function handleSessionExpired() {
      setUser(null);
    }
    window.addEventListener('projecthub:session-expired', handleSessionExpired);
    return () => window.removeEventListener('projecthub:session-expired', handleSessionExpired);
  }, []);
  useEffect(() => {
    void bootstrap();
  }, []);
  if (booting)
    return (
      <AuthLayout>
        <div className="flex items-center justify-center gap-2 text-muted-foreground" role="status">
          <Loader2 className="animate-spin" />
          <p>{t('pending')}</p>
        </div>
      </AuthLayout>
    );
  if (bootError)
    return (
      <AuthLayout>
        <Notice message={t('networkError')} error />
        <Button onClick={() => void bootstrap()}>{t('continue')}</Button>
      </AuthLayout>
    );
  return <AppRoutes user={user} onUser={adoptUser} onLogout={() => setUser(null)} />;
}
