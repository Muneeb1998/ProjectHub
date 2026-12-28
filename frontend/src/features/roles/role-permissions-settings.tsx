import { useState } from 'react';
import { BriefcaseBusiness, Crown, Shield, ShieldCheck, Users } from 'lucide-react';
import { Notice } from '@/features/auth/notice';
import { usePreferences } from '@/lib/preferences';
import { useAccessControl } from '@/contexts/access-control.context';
import {
  permissionGroups,
  previewRoleGrants,
  roleChoices,
  type CompanyPermissionKey,
  type CompanyRoleKey,
} from './role-permissions.preview';

const roleIcons = {
  OWNER: Crown,
  ADMIN: Shield,
  MANAGER: BriefcaseBusiness,
  MEMBER: Users,
} satisfies Record<CompanyRoleKey, typeof Crown>;

export function RolePermissionsSettings() {
  const { t } = usePreferences();
  const { role } = useAccessControl();
  const canManagePermissions = role === 'OWNER';
  const [selectedRole, setSelectedRole] = useState<CompanyRoleKey>('ADMIN');
  const [grants, setGrants] = useState(previewRoleGrants);
  if (!canManagePermissions) {
    return (
      <section
        className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start content-start gap-4 px-4 py-5 min-[801px]:grid-cols-[minmax(220px,0.72fr)_minmax(0,2fr)] min-[801px]:gap-7 min-[801px]:px-[38px] min-[801px]:py-8"
        aria-label={t('rolePermissionsTitle')}
      >
        <div className="col-span-full">
          <Notice message={t('rolePermissionsOwnerOnly')} error />
        </div>
      </section>
    );
  }

  const selectedRoleChoice = roleChoices.find((role) => role.key === selectedRole)!;
  const SelectedIcon = roleIcons[selectedRole];

  function togglePermission(permission: CompanyPermissionKey) {
    if (selectedRole === 'OWNER') return;
    setGrants((current) => {
      const currentRoleGrants = current[selectedRole];
      const nextRoleGrants = currentRoleGrants.includes(permission)
        ? currentRoleGrants.filter((key) => key !== permission)
        : [...currentRoleGrants, permission];
      return { ...current, [selectedRole]: nextRoleGrants };
    });
  }

  return (
    <section
      className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start content-start gap-4 px-4 py-5 min-[801px]:grid-cols-[minmax(220px,0.72fr)_minmax(0,2fr)] min-[801px]:gap-7 min-[801px]:px-[38px] min-[801px]:py-8"
      aria-label={t('rolePermissionsTitle')}
    >
      <div className="flex items-start gap-[13px] px-px py-1 min-[801px]:px-0 min-[801px]:py-5">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <ShieldCheck size={18} />
        </span>
        <div>
          <h2 className="mb-[7px] mt-px text-[15px] font-semibold tracking-[-0.02em]">
            {t('rolePermissionsTitle')}
          </h2>
          <p className="m-0 text-xs leading-[1.7] text-muted-foreground">
            {t('rolePermissionsIntro')}
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <div
          className="mb-3 flex items-start gap-[9px] rounded-[10px] border border-primary/25 bg-primary/5 px-[14px] py-3 text-xs text-muted-foreground"
          role="status"
        >
          <span className="mt-1.5 size-[7px] shrink-0 rounded-full bg-primary" aria-hidden="true" />
          {t('rolePermissionsPreviewNotice')}
        </div>

        <div
          className="mb-[14px] grid grid-cols-1 gap-[10px] sm:grid-cols-2"
          role="group"
          aria-label={t('selectRole')}
        >
          {roleChoices.map((role) => {
            const Icon = roleIcons[role.key];
            const count = grants[role.key].length;
            return (
              <button
                key={role.key}
                type="button"
                className={`flex min-h-[72px] min-w-0 items-center gap-[10px] rounded-xl border px-3 py-[11px] text-left text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedRole === role.key ? 'border-primary/60 bg-primary/5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_18%,transparent)]' : 'border-border bg-background hover:border-primary/45'}`}
                aria-pressed={selectedRole === role.key}
                onClick={() => setSelectedRole(role.key)}
              >
                <span
                  className="grid size-[34px] shrink-0 place-items-center rounded-[9px] border border-primary/20 bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <Icon size={17} />
                </span>
                <span className="grid min-w-0 gap-[3px]">
                  <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold">
                    {t(role.label)}
                  </span>
                  <span className="text-[11px] leading-[1.35] text-muted-foreground">
                    {count} /{' '}
                    {permissionGroups.reduce((total, group) => total + group.permissions.length, 0)}{' '}
                    {t('permissionsGranted')}
                  </span>
                </span>
                {role.key === 'OWNER' && (
                  <span className="ml-auto whitespace-nowrap rounded-full border border-border px-[7px] py-[3px] text-[10px] text-muted-foreground">
                    {t('alwaysOn')}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-[14px] border border-border bg-background shadow-[0_8px_26px_-22px_color-mix(in_srgb,var(--foreground)_25%,transparent)]">
          <header className="flex items-center gap-[11px] border-b border-border px-[19px] py-[17px]">
            <span
              className="grid size-[34px] shrink-0 place-items-center rounded-[9px] border border-primary/20 bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <SelectedIcon size={18} />
            </span>
            <div>
              <h3 className="mb-[3px] text-sm font-semibold">{t(selectedRoleChoice.label)}</h3>
              <p className="m-0 text-xs text-muted-foreground">
                {t(selectedRoleChoice.description)}
              </p>
            </div>
          </header>

          {selectedRole === 'OWNER' && (
            <div className="border-b border-border px-[18px] py-[11px] text-xs text-muted-foreground">
              {t('ownerPermissionsLocked')}
            </div>
          )}

          <div className="grid gap-0 px-[19px] pb-1.5">
            {permissionGroups.map((group) => (
              <section
                key={group.key}
                className="py-4 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-border"
              >
                <h4 className="mb-[5px] text-[11px] font-bold uppercase tracking-[0.07em] text-muted-foreground">
                  {t(group.title)}
                </h4>
                <div className="grid">
                  {group.permissions.map((permission) => {
                    const checked = grants[selectedRole].includes(permission.key);
                    return (
                      <label
                        key={permission.key}
                        className="flex min-h-[54px] cursor-pointer items-center justify-between gap-4 border-b border-border/70 px-px py-[9px] last:border-b-0"
                      >
                        <span className="grid min-w-0 gap-[3px]">
                          <span className="text-xs font-medium">{t(permission.label)}</span>
                          <span className="text-[11px] leading-[1.5] text-muted-foreground">
                            {t(permission.description)}
                          </span>
                        </span>
                        <input
                          className="size-[17px] shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-75"
                          type="checkbox"
                          checked={checked}
                          disabled={selectedRole === 'OWNER'}
                          onChange={() => togglePermission(permission.key)}
                          aria-label={`${t(selectedRoleChoice.label)} — ${t(permission.label)}`}
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
