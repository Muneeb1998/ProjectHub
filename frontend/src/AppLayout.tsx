import { Outlet } from 'react-router-dom';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { User } from '@/lib/api';

export function AppLayout({
  user,
  onUser,
}: {
  user: User;
  onUser: (user: User) => void;
}) {
  return (
    <SidebarProvider className="bg-background">
      <AppSidebar user={user} onUser={onUser} />
      <main className="min-h-dvh min-w-0 flex-1 bg-background">
        <Outlet context={{ user, onUser }} />
      </main>
    </SidebarProvider>
  );
}
