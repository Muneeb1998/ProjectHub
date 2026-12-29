import { useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  Crown,
  Loader2,
  RotateCcw,
  Save,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import { Notice } from '@/features/auth/notice';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { useAccessControl } from '@/contexts/access-control.context';
import { getCompanyRolePermissions, updateCompanyRolePermissions } from './role-permissions.api';
import {
  permissionGroups,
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

const initialRolePermissions: Record<CompanyRoleKey, CompanyPermissionKey[]> = {
  OWNER: [],
  ADMIN: [],
  MANAGER: [],
  MEMBER: [],
};

function copyRolePermissions(
  permissions: Record<CompanyRoleKey, CompanyPermissionKey[]>,
): Record<CompanyRoleKey, CompanyPermissionKey[]> {
  return {
    OWNER: [...permissions.OWNER],
    ADMIN: [...permissions.ADMIN],
    MANAGER: [...permissions.MANAGER],
    MEMBER: [...permissions.MEMBER],
  };
}

export function RolePermissionsSettings() {
  const { t } = usePreferences();
  const toast = useToast();
  const { isCompanyOwner } = useAccessControl();
  const canManagePermissions = isCompanyOwner;
  const [selectedRole, setSelectedRole] = useState<CompanyRoleKey>('ADMIN');
  const [grants, setGrants] = useState(initialRolePermissions);
  const [savedGrants, setSavedGrants] = useState(initialRolePermissions);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!canManagePermissions) return;
    let active = true;
    setLoading(true);
    setLoadError('');
    void getCompanyRolePermissions()
      .then((result) => {
        if (!active) return;
        const nextGrants = copyRolePermissions(result);
        setGrants(nextGrants);
        setSavedGrants(nextGrants);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof ApiError ? cause.code : 'networkError');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canManagePermissions, retry]);

  const dirty = useMemo(() => {
    const current = [...grants[selectedRole]].sort();
    const savedPermissions = [...savedGrants[selectedRole]].sort();
    return (
      current.length !== savedPermissions.length ||
      current.some((key, index) => key !== savedPermissions[index])
    );
  }, [grants, savedGrants, selectedRole]);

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

  if (loading || loadError) {
    return (
      <section
        className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start content-start gap-4 px-4 py-5 min-[801px]:grid-cols-[minmax(220px,0.72fr)_minmax(0,2fr)] min-[801px]:gap-7 min-[801px]:px-[38px] min-[801px]:py-8"
        aria-label={t('rolePermissionsTitle')}
      >
        <div className="col-span-full rounded-xl border border-border bg-background p-5">
          {loading ? (
            <div className="space-y-4" role="status" aria-busy="true">
              <Skeleton className="h-5 w-56" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
          ) : (
            <>
              <Notice message={t(loadError)} error />
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => setRetry((value) => value + 1)}
              >
                {t('retry')}
              </Button>
            </>
          )}
        </div>
      </section>
    );
  }

  const selectedRoleChoice = roleChoices.find((choice) => choice.key === selectedRole)!;
  const SelectedIcon = roleIcons[selectedRole];

  function togglePermission(permission: CompanyPermissionKey) {
    setSaveError('');
    setGrants((current) => {
      const currentRoleGrants = current[selectedRole];
      const nextRoleGrants = currentRoleGrants.includes(permission)
        ? currentRoleGrants.filter((key) => key !== permission)
        : [...currentRoleGrants, permission];
      return { ...current, [selectedRole]: nextRoleGrants };
    });
  }

  async function savePermissions() {
    if (!dirty || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const result = await updateCompanyRolePermissions(selectedRole, grants[selectedRole]);
      const nextGrants = { ...grants, [selectedRole]: result.permissionKeys };
      setGrants(nextGrants);
      setSavedGrants(copyRolePermissions(nextGrants));
      toast.success(t('rolePermissionsSaved'));
    } catch (cause) {
      setSaveError(cause instanceof ApiError ? cause.code : 'networkError');
    } finally {
      setSaving(false);
    }
  }

  function resetPermissions() {
    setGrants((current) => ({ ...current, [selectedRole]: [...savedGrants[selectedRole]] }));
    setSaveError('');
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
          {t('rolePermissionsSaveNotice')}
        </div>
        {saveError && (
          <div className="mb-3">
            <Notice message={t(saveError)} error />
          </div>
        )}
        <div
          className="mb-[14px] grid grid-cols-1 gap-[10px] sm:grid-cols-2"
          role="group"
          aria-label={t('selectRole')}
        >
          {roleChoices.map((choice) => {
            const Icon = roleIcons[choice.key];
            const count = grants[choice.key].length;
            return (
              <button
                key={choice.key}
                type="button"
                className={`flex min-h-[72px] min-w-0 items-center gap-[10px] rounded-xl border px-3 py-[11px] text-left text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedRole === choice.key ? 'border-primary/60 bg-primary/5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_18%,transparent)]' : 'border-border bg-background hover:border-primary/45'}`}
                aria-pressed={selectedRole === choice.key}
                onClick={() => {
                  setSelectedRole(choice.key);
                  setSaveError('');
                }}
              >
                <span
                  className="grid size-[34px] shrink-0 place-items-center rounded-[9px] border border-primary/20 bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <Icon size={17} />
                </span>
                <span className="grid min-w-0 gap-[3px]">
                  <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold">
                    {t(choice.label)}
                  </span>
                  <span className="text-[11px] leading-[1.35] text-muted-foreground">
                    {count} /{' '}
                    {permissionGroups.reduce((total, group) => total + group.permissions.length, 0)}{' '}
                    {t('permissionsGranted')}
                  </span>
                </span>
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
                        <input
                          className="peer sr-only"
                          type="checkbox"
                          role="switch"
                          checked={checked}
                          disabled={saving}
                          onChange={() => togglePermission(permission.key)}
                          aria-label={`${t(selectedRoleChoice.label)} — ${t(permission.label)}`}
                        />
                        <span className="grid min-w-0 gap-[3px]">
                          <span className="text-xs font-medium">{t(permission.label)}</span>
                          <span className="text-[11px] leading-[1.5] text-muted-foreground">
                            {t(permission.description)}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className="relative h-6 w-11 shrink-0 rounded-full bg-muted transition-colors after:absolute after:left-1 after:top-1 after:size-4 after:rounded-full after:bg-background after:shadow-sm after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-60"
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
          <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-[19px] py-4">
            <Button
              type="button"
              variant="outline"
              disabled={!dirty || saving}
              onClick={resetPermissions}
            >
              <RotateCcw />
              {t('resetChanges')}
            </Button>
            <Button
              type="button"
              disabled={!dirty || saving}
              onClick={() => void savePermissions()}
            >
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              {t(saving ? 'pending' : 'saveChanges')}
            </Button>
          </footer>
        </div>
      </div>
    </section>
  );
}
