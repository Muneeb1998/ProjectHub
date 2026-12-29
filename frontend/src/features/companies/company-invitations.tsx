import { useEffect, useState } from 'react';
import { Loader2, Mail, Plus, RefreshCw, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import { useConfirmation } from '@/components/ui/confirmation-provider';
import { Notice } from '@/features/auth/notice';
import { ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { EmailRoleForm } from './email-role-form';
import {
  createCompanyInvitation,
  getCompanyInvitations,
  resendCompanyInvitation,
  revokeCompanyInvitation,
  type CompanyInvitation,
} from './company-invitations.api';
import { companyRoleTranslationKey, type CompanyRole } from './company-membership';

const millisecondsPerDay = 24 * 60 * 60 * 1000;

export function CompanyInvitations({
  canCreate,
  canResend,
  canRevoke,
}: {
  canCreate: boolean;
  canResend: boolean;
  canRevoke: boolean;
}) {
  const { t } = usePreferences();
  const toast = useToast();
  const { confirm } = useConfirmation();
  const [invitations, setInvitations] = useState<CompanyInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [busyInvitationId, setBusyInvitationId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    void getCompanyInvitations()
      .then(({ invitations: companyInvitations }) => {
        if (active) setInvitations(companyInvitations);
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
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(t(cause instanceof ApiError ? cause.code : 'networkError'));
    }
  }

  async function resend(invitation: CompanyInvitation) {
    setBusyInvitationId(invitation.id);
    try {
      const { invitation: updatedInvitation } = await resendCompanyInvitation(invitation.id);
      setInvitations((current) =>
        current.map((item) =>
          item.id === invitation.id ? { ...item, expiresAt: updatedInvitation.expiresAt } : item,
        ),
      );
      toast.success(t('invitationResent'));
    } catch (cause) {
      toast.error(t(cause instanceof ApiError ? cause.code : 'networkError'));
    } finally {
      setBusyInvitationId(null);
    }
  }

  async function revoke(invitation: CompanyInvitation) {
    const confirmed = await confirm({
      title: t('revokeInvitationConfirmationTitle'),
      description: t('revokeInvitationConfirmationText'),
      confirmLabel: t('revokeInvitation'),
      cancelLabel: t('cancel'),
    });
    if (!confirmed) return;

    setBusyInvitationId(invitation.id);
    try {
      await revokeCompanyInvitation(invitation.id);
      setInvitations((current) => current.filter((item) => item.id !== invitation.id));
      toast.success(t('invitationRevoked'));
    } catch (cause) {
      toast.error(t(cause instanceof ApiError ? cause.code : 'networkError'));
    } finally {
      setBusyInvitationId(null);
    }
  }

  return (
    <section
      className="mx-auto grid w-full max-w-[1440px] gap-4 px-4 py-5 pb-[30px] min-[801px]:gap-5 min-[801px]:px-[38px] min-[801px]:pt-[30px] min-[801px]:pb-[44px]"
      aria-label={t('invitations')}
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
              {t('invitationsTitle')}
            </h2>
            <p className="m-0 text-xs leading-[1.7] text-muted-foreground">
              {t('invitationsIntro')}
            </p>
          </div>
        </div>
        {canCreate && (
          <Button
            type="button"
            className="min-h-10 px-[15px]"
            aria-expanded={formOpen}
            aria-controls="company-invitation-form"
            onClick={() => {
              setFormOpen((open) => !open);
            }}
          >
            {formOpen ? <X size={16} /> : <Plus size={16} />}
            {t(formOpen ? 'cancel' : 'addMember')}
          </Button>
        )}
      </header>

      {canCreate && formOpen && (
        <EmailRoleForm
          id="company-invitation-form"
          title="inviteMemberTitle"
          description="inviteMemberIntro"
          notice="invitationFormNotice"
          submitLabel="sendInvitation"
          onSubmit={submit}
        />
      )}

      <section
        className="overflow-hidden rounded-2xl border border-border bg-[var(--preview-bg)] shadow-[0_8px_26px_-22px_color-mix(in_srgb,var(--foreground)_25%,transparent)]"
        aria-labelledby="invitation-list-title"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-[17px] py-[18px] min-[801px]:px-6 min-[801px]:py-[21px]">
          <div>
            <h3
              id="invitation-list-title"
              className="m-0 text-[15px] font-semibold tracking-[-0.02em]"
            >
              {t('invitationListTitle')}
            </h3>
            <p className="mb-0 mt-[6px] text-xs leading-[1.65] text-muted-foreground">
              {t('invitationListIntro')}
            </p>
          </div>
          {loading ? (
            <Skeleton className="size-8 rounded-full" />
          ) : (
            <span
              className="grid size-[30px] shrink-0 place-items-center rounded-full border border-border text-xs font-semibold text-muted-foreground"
              aria-label={`${invitations.length} ${t('invitations')}`}
            >
              {invitations.length}
            </span>
          )}
        </div>
        {loading ? (
          <ul
            className="m-0 list-none p-0"
            role="status"
            aria-busy="true"
            aria-label={t('loadingInvitations')}
          >
            {Array.from({ length: 3 }, (_, index) => (
              <li
                className="grid min-h-[78px] grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-[10px] gap-y-[10px] px-[17px] py-[14px] first:border-t-0 min-[801px]:grid-cols-[38px_minmax(0,1fr)_minmax(110px,0.4fr)_minmax(190px,auto)] min-[801px]:gap-[14px] min-[801px]:px-6 min-[801px]:py-[13px] [&+li]:border-t [&+li]:border-border"
                key={index}
                aria-hidden="true"
              >
                <Skeleton className="size-9 shrink-0 rounded-xl" />
                <div className="grid min-w-0 gap-[5px]">
                  <Skeleton className="h-4 w-44 max-w-[55vw]" />
                  <Skeleton className="mt-2 h-3 w-28" />
                </div>
                <Skeleton className="ml-auto h-7 w-20 rounded-full" />
                <Skeleton className="ml-4 h-3 w-16" />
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
        ) : invitations.length === 0 ? (
          <div className="grid min-h-[130px] place-content-center justify-items-center gap-[10px] px-4 text-xs text-muted-foreground">
            <Mail size={18} aria-hidden="true" />
            <p className="m-0">{t('noInvitations')}</p>
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {invitations.map((invitation) => {
              const remainingTime = new Date(invitation.expiresAt).getTime() - Date.now();
              const expired = remainingTime <= 0;
              const remainingDays = Math.max(1, Math.ceil(remainingTime / millisecondsPerDay));

              return (
                <li
                  className="grid min-h-[78px] grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-[10px] gap-y-[10px] px-[17px] py-[14px] first:border-t-0 min-[801px]:grid-cols-[38px_minmax(0,1fr)_minmax(110px,0.4fr)_minmax(190px,auto)] min-[801px]:gap-[14px] min-[801px]:px-6 min-[801px]:py-[13px] [&+li]:border-t [&+li]:border-border"
                  key={invitation.id}
                >
                  <span
                    className="grid size-9 place-items-center rounded-[11px] border border-primary/20 bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <Mail size={16} />
                  </span>
                  <div className="grid min-w-0 gap-[5px]">
                    <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-medium text-foreground">
                      {invitation.email}
                    </strong>
                    <span className="text-[11px] text-muted-foreground">
                      {expired
                        ? t('invitationExpired')
                        : `${t('invitationExpiresIn')} ${remainingDays} ${t('days')}`}
                    </span>
                  </div>
                  <span className="inline-flex min-h-[27px] w-fit items-center rounded-full border border-border bg-background px-[10px] text-[11px] font-medium max-[800px]:col-start-2 max-[800px]:row-start-2">
                    {t(companyRoleTranslationKey[invitation.role.key])}
                  </span>
                  {(canResend || canRevoke) && (
                    <div className="flex flex-wrap items-center justify-end gap-2 max-[800px]:col-start-3 max-[800px]:row-span-2 max-[800px]:row-start-1 max-[800px]:justify-self-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyInvitationId !== null}
                        aria-label={`${t('resendInvitation')} ${invitation.email}`}
                        onClick={() => void resend(invitation)}
                      >
                        {busyInvitationId === invitation.id ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <RefreshCw />
                        )}
                        {t('resendInvitation')}
                      </Button>
                      {canRevoke && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={busyInvitationId !== null}
                          aria-label={`${t('revokeInvitation')} ${invitation.email}`}
                          onClick={() => void revoke(invitation)}
                        >
                          {busyInvitationId === invitation.id ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            <X />
                          )}
                          {t('revokeInvitation')}
                        </Button>
                      )}
                    </div>
                  )}
                  {!canResend && !canRevoke && (
                    <span
                      className={`inline-flex items-center gap-[7px] text-[11px] ${expired ? 'text-destructive' : 'text-muted-foreground'} max-[800px]:col-start-3 max-[800px]:row-span-2 max-[800px]:row-start-1 max-[800px]:justify-self-end`}
                    >
                      <span
                        className={`size-[7px] rounded-full ${expired ? 'bg-destructive' : 'bg-[var(--warning-fg)]'}`}
                        aria-hidden="true"
                      />
                      {t(expired ? 'invitationExpired' : 'invitationPending')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
