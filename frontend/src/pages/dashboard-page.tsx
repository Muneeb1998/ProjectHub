import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleUserRound,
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
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Brand } from '@/components/brand';
import { Notice } from '@/features/auth/notice';
import { api, apiRequest, ApiError, type User } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { CompanySettingsForm } from '@/features/companies/company-settings-form';
import { useAccessControl } from '@/contexts/access-control.context';
import { CompanyInvitations } from '@/features/companies/company-invitations';
import { CompanyMembers } from '@/features/companies/company-members';
import { ProfileDetails } from '@/features/account/profile-details';
import { RolePermissionsSettings } from '@/features/roles/role-permissions-settings';

export function DashboardPage({
  user,
  onUser,
  view = 'dashboard',
}: {
  user: User;
  onUser: (user: User) => void;
  view?: 'dashboard' | 'company-settings' | 'permissions' | 'invitations' | 'members' | 'profile';
}) {
  const navigate = useNavigate();
  const { isCompanyOwner, can, canAny } = useAccessControl();
  const canManagePermissions = isCompanyOwner;
  const canViewSettingsMenu =
    canManagePermissions ||
    canAny(['settings.company.view', 'settings.invitations.view', 'settings.members.view']);
  const { t, language, theme, setTheme } = usePreferences();
  const [error, setError] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [preferenceBusy, setPreferenceBusy] = useState(false);
  const [menuError, setMenuError] = useState('');
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(() => {
    const savedState = window.localStorage.getItem('projecthub-sidebar');
    return window.matchMedia('(max-width: 640px)').matches || savedState === 'collapsed';
  });
  const isSettingsView =
    view === 'company-settings' ||
    view === 'permissions' ||
    view === 'invitations' ||
    view === 'members';
  const [settingsOpen, setSettingsOpen] = useState(isSettingsView);
  useEffect(() => {
    if (isSettingsView) setSettingsOpen(true);
  }, [isSettingsView]);
  useEffect(() => {
    if (window.matchMedia('(max-width: 640px)').matches) return;
    window.localStorage.setItem('projecthub-sidebar', collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);
  useEffect(() => {
    if (view !== 'dashboard') return;
    let active = true;
    void apiRequest('dashboard')
      .then(() => undefined)
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.code === 'company.required') {
          navigate('/company/setup', { replace: true });
        } else if (cause instanceof ApiError && cause.status === 401) {
          navigate('/login', { replace: true });
        } else {
          setError(cause instanceof ApiError ? cause.code : 'networkError');
        }
      });
    return () => {
      active = false;
    };
  }, [navigate, view]);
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
      setMenuError(cause instanceof ApiError ? cause.code : 'networkError');
    } finally {
      setPreferenceBusy(false);
    }
  }

  return (
    <div className={`dashboard-shell${collapsed ? ' is-collapsed' : ''}`}>
      <aside className="dashboard-sidebar" aria-label={t('mainNavigation')}>
        <div className="dashboard-brand">
          <Brand to="/dashboard" />
          <button
            className="dashboard-collapse-button"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={t(collapsed ? 'expandSidebar' : 'collapseSidebar')}
            title={t(collapsed ? 'expandSidebar' : 'collapseSidebar')}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>
        <nav className="dashboard-navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `dashboard-nav-link${isActive ? ' active' : ''}`}
            aria-label={t('dashboard')}
            title={collapsed ? t('dashboard') : undefined}
          >
            <LayoutDashboard size={17} strokeWidth={1.8} />
            <span>{t('dashboard')}</span>
          </NavLink>
          {canViewSettingsMenu && (
            <div className="dashboard-settings-group">
              <button
                className={`dashboard-nav-link dashboard-settings-toggle${isSettingsView ? ' active' : ''}`}
                type="button"
                onClick={() => {
                  if (collapsed) {
                    setCollapsed(false);
                    setSettingsOpen(true);
                    return;
                  }
                  setSettingsOpen((value) => !value);
                }}
                aria-expanded={collapsed ? undefined : settingsOpen}
                aria-label={t('settings')}
                title={collapsed ? t('settings') : undefined}
              >
                <Settings size={17} strokeWidth={1.8} />
                <span>{t('settings')}</span>
                {!collapsed && (
                  <ChevronDown
                    className={settingsOpen ? 'settings-chevron open' : 'settings-chevron'}
                    size={15}
                  />
                )}
              </button>
              {settingsOpen && !collapsed && (
                <>
                  {can('settings.company.view') && (
                    <NavLink
                      to="/company/settings"
                      className={({ isActive }) =>
                        `dashboard-subnav-link${isActive ? ' active' : ''}`
                      }
                    >
                      <Building2 size={15} />
                      <span>{t('company')}</span>
                    </NavLink>
                  )}
                  {canManagePermissions && (
                    <NavLink
                      to="/company/permissions"
                      className={({ isActive }) =>
                        `dashboard-subnav-link${isActive ? ' active' : ''}`
                      }
                    >
                      <ShieldCheck size={15} />
                      <span>{t('rolePermissionsNav')}</span>
                    </NavLink>
                  )}
                  {can('settings.invitations.view') && (
                    <NavLink
                      to="/company/invitations"
                      className={({ isActive }) =>
                        `dashboard-subnav-link${isActive ? ' active' : ''}`
                      }
                    >
                      <Mail size={15} />
                      <span>{t('invitations')}</span>
                    </NavLink>
                  )}
                  {can('settings.members.view') && (
                    <NavLink
                      to="/company/members"
                      className={({ isActive }) =>
                        `dashboard-subnav-link${isActive ? ' active' : ''}`
                      }
                    >
                      <Users size={15} />
                      <span>{t('members')}</span>
                    </NavLink>
                  )}
                </>
              )}
            </div>
          )}
        </nav>
        <div className="dashboard-account-area" ref={accountMenuRef}>
          <button
            className="dashboard-account-trigger"
            type="button"
            aria-label={t('accountMenu')}
            aria-haspopup="menu"
            aria-expanded={accountMenuOpen}
            onClick={() => {
              setMenuError('');
              setAccountMenuOpen((open) => !open);
            }}
          >
            <span className="dashboard-avatar" aria-hidden="true">
              {initials || 'U'}
            </span>
            <span className="dashboard-account-name">{user.name}</span>
            <ChevronUp className="dashboard-account-chevron" size={15} />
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
      </aside>
      <main className="dashboard-main" aria-label="Dashboard content">
        {view === 'company-settings' && (
          <>
            <h1 className="dashboard-page-title">{t('companySettings')}</h1>
            <CompanySettingsForm />
          </>
        )}
        {view === 'permissions' && (
          <>
            <h1 className="dashboard-page-title">{t('rolePermissionsTitle')}</h1>
            <RolePermissionsSettings />
          </>
        )}
        {view === 'invitations' && (
          <>
            <h1 className="dashboard-page-title">{t('invitations')}</h1>
            <CompanyInvitations
              canCreate={can('settings.invitations.create')}
              canResend={can('settings.invitations.resend')}
              canRevoke={can('settings.invitations.revoke')}
            />
          </>
        )}
        {view === 'members' && (
          <>
            <h1 className="dashboard-page-title">{t('members')}</h1>
            <CompanyMembers canInvite={can('settings.invitations.create')} />
          </>
        )}
        {view === 'profile' && (
          <>
            <h1 className="dashboard-page-title">{t('profile')}</h1>
            <div className="profile-page-content">
              <ProfileDetails user={user} onUser={onUser} />
            </div>
          </>
        )}
        {error && (
          <div className="dashboard-error">
            <Notice message={t(error)} error />
          </div>
        )}
      </main>
    </div>
  );
}
