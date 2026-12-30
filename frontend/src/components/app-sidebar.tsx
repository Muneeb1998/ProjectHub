import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleUserRound,
  LayoutDashboard,
  Mail,
  Monitor,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { Brand } from '@/components/brand';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAccessControl } from '@/contexts/access-control.context';
import { api, getApiErrorCode, type User } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function AppSidebar({ user, onUser }: { user: User; onUser: (user: User) => void }) {
  return <AppSidebarContent user={user} onUser={onUser} />;
}

function AppSidebarContent({ user, onUser }: { user: User; onUser: (user: User) => void }) {
  const { collapsed, isMobile, setCollapsed } = useSidebar();
  const location = useLocation();
  const { isCompanyOwner, can, canAny } = useAccessControl();
  const { t, language, theme, setTheme } = usePreferences();
  const canViewSettingsMenu =
    isCompanyOwner ||
    canAny(['settings.company.view', 'settings.invitations.view', 'settings.members.view']);
  const isSettingsView = location.pathname.startsWith('/company/');
  const [settingsOpen, setSettingsOpen] = useState(isSettingsView);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [preferenceBusy, setPreferenceBusy] = useState(false);
  const [menuError, setMenuError] = useState('');
  const accountMenuRef = useRef<HTMLDivElement>(null);

  function closeMobileSidebar() {
    if (isMobile) setCollapsed(true);
  }

  useEffect(() => {
    if (isSettingsView) setSettingsOpen(true);
  }, [isSettingsView]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    function dismiss(event: PointerEvent) {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
        setAppearanceOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        setAppearanceOpen(false);
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase())
    .join('');

  async function saveTheme(nextTheme: 'system' | 'light' | 'dark') {
    const previousTheme = theme;
    setMenuError('');
    setTheme(nextTheme);
    setPreferenceBusy(true);
    try {
      const result = await api<{ user: User }>('preferences', 'PATCH', {
        language,
        theme: nextTheme,
      });
      onUser(result.user);
    } catch (cause) {
      setTheme(previousTheme);
      setMenuError(getApiErrorCode(cause));
    } finally {
      setPreferenceBusy(false);
    }
  }

  return (
    <Sidebar aria-label={t('mainNavigation')} closeLabel={t('closeSidebar')}>
      <SidebarHeader className="px-3 pb-5 pt-4">
        <div className="flex min-w-0 items-center justify-between gap-2 group-data-[collapsible=icon]:flex-col">
          <Brand to="/dashboard" compact={collapsed} onClick={closeMobileSidebar} />
          <SidebarTrigger
            aria-label={t(collapsed ? 'expandSidebar' : 'collapseSidebar')}
            title={t(collapsed ? 'expandSidebar' : 'collapseSidebar')}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </SidebarTrigger>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={location.pathname === '/dashboard'}
                tooltip={t('dashboard')}
              >
                <NavLink to="/dashboard" aria-label={t('dashboard')} onClick={closeMobileSidebar}>
                  <LayoutDashboard size={17} strokeWidth={1.8} />
                  <span className="group-data-[collapsible=icon]:hidden">{t('dashboard')}</span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {canViewSettingsMenu && (
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isSettingsView}
                  tooltip={t('settings')}
                  aria-expanded={collapsed ? undefined : settingsOpen}
                  onClick={() => {
                    if (collapsed) {
                      setCollapsed(false);
                      setSettingsOpen(true);
                      return;
                    }
                    setSettingsOpen((open) => !open);
                  }}
                >
                  <Settings size={17} strokeWidth={1.8} />
                  <span className="group-data-[collapsible=icon]:hidden">{t('settings')}</span>
                  {!collapsed && (
                    <ChevronDown
                      className={`ml-auto transition-transform ${settingsOpen ? 'rotate-180' : ''}`}
                      size={15}
                    />
                  )}
                </SidebarMenuButton>
                {settingsOpen && !collapsed && (
                  <SidebarMenuSub>
                    {can('settings.company.view') && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={location.pathname === '/company/settings'}
                        >
                          <NavLink to="/company/settings" onClick={closeMobileSidebar}>
                            <Building2 size={15} />
                            <span>{t('company')}</span>
                          </NavLink>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                    {isCompanyOwner && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={location.pathname === '/company/permissions'}
                        >
                          <NavLink to="/company/permissions" onClick={closeMobileSidebar}>
                            <ShieldCheck size={15} />
                            <span>{t('rolePermissionsNav')}</span>
                          </NavLink>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                    {can('settings.invitations.view') && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={location.pathname === '/company/invitations'}
                        >
                          <NavLink to="/company/invitations" onClick={closeMobileSidebar}>
                            <Mail size={15} />
                            <span>{t('invitations')}</span>
                          </NavLink>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                    {can('settings.members.view') && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          asChild
                          isActive={location.pathname === '/company/members'}
                        >
                          <NavLink to="/company/members" onClick={closeMobileSidebar}>
                            <Users size={15} />
                            <span>{t('members')}</span>
                          </NavLink>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="relative">
        <div ref={accountMenuRef} className="relative min-w-0">
          <button
            className="flex min-h-10 w-full min-w-0 items-center gap-2 rounded-md border-0 bg-transparent p-1 text-left text-foreground transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center"
            type="button"
            aria-label={t('accountMenu')}
            aria-haspopup="menu"
            aria-expanded={accountMenuOpen}
            onClick={() => {
              setMenuError('');
              setAccountMenuOpen((open) => !open);
            }}
          >
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full border border-primary/20 bg-primary/10 text-xs font-semibold text-primary"
              aria-hidden="true"
            >
              {initials || 'U'}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs font-medium group-data-[collapsible=icon]:hidden">
              {user.name}
            </span>
            <ChevronUp
              className="shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
              size={15}
            />
          </button>
          {accountMenuOpen && (
            <div className="account-menu" role="menu" aria-label={t('accountMenu')}>
              <div className="account-menu-profile">
                <span className="account-menu-avatar" aria-hidden="true">
                  {initials || 'U'}
                </span>
                <span className="account-menu-identity">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </span>
              </div>
              <div className="account-menu-divider" />
              <NavLink
                to="/profile"
                role="menuitem"
                className="account-menu-item"
                onClick={() => setAccountMenuOpen(false)}
              >
                <CircleUserRound size={16} />
                <span>{t('profile')}</span>
                <ChevronRight className="account-menu-arrow" size={14} />
              </NavLink>
              <button
                className="account-menu-item"
                type="button"
                role="menuitem"
                aria-expanded={appearanceOpen}
                onClick={() => setAppearanceOpen((open) => !open)}
              >
                <Palette size={16} />
                <span>{t('appearance')}</span>
                <ChevronRight
                  className={`account-menu-arrow${appearanceOpen ? ' account-menu-arrow-open' : ''}`}
                  size={14}
                />
              </button>
              {appearanceOpen && (
                <div
                  className="account-appearance-options"
                  role="group"
                  aria-label={t('appearance')}
                >
                  {(
                    [
                      ['system', Monitor],
                      ['light', Sun],
                      ['dark', Moon],
                    ] as const
                  ).map(([option, Icon]) => (
                    <button
                      key={option}
                      className="account-appearance-option"
                      type="button"
                      aria-pressed={theme === option}
                      disabled={preferenceBusy}
                      onClick={() => void saveTheme(option)}
                    >
                      <Icon size={15} />
                      <span>{t(option)}</span>
                      {theme === option && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
              {menuError && (
                <p className="account-menu-error" role="alert">
                  {t(menuError)}
                </p>
              )}
              <div className="account-menu-divider" />
              <button
                className="account-menu-item account-menu-delete"
                type="button"
                role="menuitem"
                disabled
                title={t('profileDeletionUnavailable')}
              >
                <Trash2 size={16} />
                <span>{t('deleteProfile')}</span>
                <span className="account-menu-soon">{t('comingSoon')}</span>
              </button>
              <p className="account-menu-footnote">{t('profileDeletionUnavailable')}</p>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
