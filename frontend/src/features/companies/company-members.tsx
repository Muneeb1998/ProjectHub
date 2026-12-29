import { useEffect, useState } from 'react';
import { Plus, UserRound, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import { Notice } from '@/features/auth/notice';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { EmailRoleForm } from './email-role-form';
import { createCompanyInvitation } from './company-invitations.api';
import { getCompanyMembers, type CompanyMember } from './company-members.api';
import { companyRoleTranslationKey, type CompanyRole } from './company-membership';

export function CompanyMembers({ canInvite }: { canInvite: boolean }) {
  const { t } = usePreferences();
  const toast = useToast();
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    void getCompanyMembers()
      .then(({ members: companyMembers }) => {
        if (active) setMembers(companyMembers);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setLoadError(cause instanceof ApiError ? cause.code : 'networkError');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  async function submit(email: string, role: Exclude<CompanyRole, 'OWNER'>) {
    try {
      await createCompanyInvitation({ email, role });
      toast.success(t('invitationSent'));
      setFormOpen(false);
    } catch (cause) {
      toast.error(t(cause instanceof ApiError ? cause.code : 'networkError'));
    }
  }

  return (
    <section
      className="mx-auto grid w-full max-w-[1440px] gap-4 px-4 py-5 pb-[30px] min-[801px]:gap-5 min-[801px]:px-[38px] min-[801px]:pt-[30px] min-[801px]:pb-[44px]"
      aria-label={t('members')}
    >
      <header className="flex items-start justify-between gap-5 min-[801px]:items-center">
        <div className="flex items-start gap-[13px]">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-primary/20 bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <Users size={18} />
          </span>
          <div>
            <h2 className="mb-[7px] mt-px text-[15px] font-semibold tracking-[-0.02em]">
              {t('companyMembersTitle')}
            </h2>
            <p className="m-0 text-xs leading-[1.7] text-muted-foreground">
              {t('companyMembersIntro')}
            </p>
          </div>
        </div>
        {canInvite && (
          <Button
            type="button"
            className="min-h-10 shrink-0 px-[15px]"
            aria-expanded={formOpen}
            aria-controls="company-member-form"
            onClick={() => {
              setFormOpen((open) => !open);
            }}
          >
            {formOpen ? <X size={16} /> : <Plus size={16} />}
            {t(formOpen ? 'cancel' : 'addMember')}
          </Button>
        )}
      </header>

      {formOpen && (
        <EmailRoleForm
          id="company-member-form"
          title="inviteMemberTitle"
          description="inviteMemberIntro"
          notice="invitationFormNotice"
          submitLabel="sendInvitation"
          onSubmit={submit}
        />
      )}

      <section
        className="overflow-hidden rounded-2xl border border-border bg-[var(--preview-bg)] shadow-[0_8px_26px_-22px_color-mix(in_srgb,var(--foreground)_25%,transparent)]"
        aria-labelledby="company-member-list-title"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-[17px] py-[18px] min-[801px]:px-6 min-[801px]:py-[21px]">
          <div>
            <h3
              id="company-member-list-title"
              className="m-0 text-[15px] font-semibold tracking-[-0.02em]"
            >
              {t('memberListTitle')}
            </h3>
            <p className="mb-0 mt-[6px] text-xs leading-[1.65] text-muted-foreground">
              {t('memberListIntro')}
            </p>
          </div>
          {loading ? (
            <Skeleton className="size-8 rounded-full" />
          ) : (
            <span
              className="grid size-[30px] shrink-0 place-items-center rounded-full border border-border text-xs font-semibold text-muted-foreground"
              aria-label={`${members.length} ${t('members')}`}
            >
              {members.length}
            </span>
          )}
        </div>
        {loading ? (
          <ul
            className="m-0 list-none p-0"
            role="status"
            aria-busy="true"
            aria-label={t('loadingMembers')}
          >
            {Array.from({ length: 4 }, (_, index) => (
              <li
                className="grid min-h-[78px] grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-[10px] gap-y-[10px] px-[17px] py-[14px] first:border-t-0 min-[801px]:grid-cols-[38px_minmax(0,1fr)_auto] min-[801px]:gap-[14px] min-[801px]:px-6 min-[801px]:py-[13px] [&+li]:border-t [&+li]:border-border"
                key={index}
                aria-hidden="true"
              >
                <Skeleton className="size-9 shrink-0 rounded-xl" />
                <div className="grid min-w-0 gap-[5px]">
                  <Skeleton className="h-4 w-36 max-w-[55vw]" />
                  <Skeleton className="mt-2 h-3 w-48 max-w-[65vw]" />
                </div>
                <Skeleton className="ml-auto h-7 w-20 rounded-full" />
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <div
            className="grid min-h-[130px] place-content-center justify-items-center gap-[10px] px-4 text-xs text-muted-foreground"
            role="alert"
          >
            <Notice message={t(loadError)} error />
            <Button type="button" variant="outline" onClick={() => setRetry((value) => value + 1)}>
              {t('retry')}
            </Button>
          </div>
        ) : members.length === 0 ? (
          <div className="grid min-h-[130px] place-content-center justify-items-center gap-[10px] px-4 text-xs text-muted-foreground">
            <UserRound size={18} aria-hidden="true" />
            <p className="m-0">{t('noCompanyMembers')}</p>
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {members.map((member) => (
              <li
                className="grid min-h-[78px] grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-[10px] gap-y-[10px] px-[17px] py-[14px] first:border-t-0 min-[801px]:grid-cols-[38px_minmax(0,1fr)_auto] min-[801px]:gap-[14px] min-[801px]:px-6 min-[801px]:py-[13px] [&+li]:border-t [&+li]:border-border"
                key={member.id}
              >
                <span
                  className="grid size-9 place-items-center rounded-[11px] border border-primary/20 bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  {member.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toLocaleUpperCase())
                    .join('') || <UserRound size={16} />}
                </span>
                <div className="grid min-w-0 gap-[5px]">
                  <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-medium text-foreground">
                    {member.name}
                  </strong>
                  <span className="text-[11px] text-muted-foreground">{member.email}</span>
                </div>
                <span className="inline-flex min-h-[27px] w-fit items-center rounded-full border border-border bg-background px-[10px] text-[11px] font-medium">
                  {t(companyRoleTranslationKey[member.role])}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
