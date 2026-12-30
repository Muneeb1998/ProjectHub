import { AuthForm } from '@/components/auth/auth-form';
import type { User } from '@/lib/api';

export function LoginPage({ onUser }: { onUser: (user: User) => void }) {
  return <AuthForm kind="login" onUser={onUser} />;
}
