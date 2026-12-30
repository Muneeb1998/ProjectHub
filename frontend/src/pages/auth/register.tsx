import { AuthForm } from '@/components/auth/auth-form';
import type { User } from '@/lib/api';

export function RegisterPage({ onUser }: { onUser: (user: User) => void }) {
  return <AuthForm kind="register" onUser={onUser} />;
}
