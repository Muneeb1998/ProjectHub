import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePreferences } from '@/lib/preferences';
import {
  companyMemberRoleOptions,
  companyRoleTranslationKey,
  type CompanyRole,
} from './company-membership';

export function EmailRoleForm({
  id,
  title,
  description,
  notice,
  submitLabel,
  onSubmit,
}: {
  id: string;
  title: string;
  description: string;
  notice: string;
  submitLabel: string;
  onSubmit: (email: string, role: Exclude<CompanyRole, 'OWNER'>) => void | Promise<void>;
}) {
  const { t } = usePreferences();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Exclude<CompanyRole, 'OWNER'> | ''>('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || busy) return;
    setBusy(true);
    try {
      await onSubmit(email.trim().toLocaleLowerCase(), role);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      id={id}
      className="grid gap-5 overflow-hidden rounded-2xl border border-border bg-[var(--preview-bg)] p-[19px_17px] shadow-[0_8px_26px_-22px_color-mix(in_srgb,var(--foreground)_25%,transparent)] min-[801px]:px-6 min-[801px]:py-[22px]"
      onSubmit={(event) => void submit(event)}
      aria-busy={busy}
    >
      <div>
        <div>
          <h3 className="m-0 text-[15px] font-semibold tracking-[-0.02em]">{t(title)}</h3>
          <p className="mb-0 mt-[6px] text-xs leading-[1.65] text-muted-foreground">
            {t(description)}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 min-[801px]:grid-cols-[minmax(0,1.4fr)_minmax(180px,0.6fr)]">
        <div className="flex flex-col gap-2">
          <Label className="text-[13px] font-semibold" htmlFor={`${id}-email`}>
            {t('email')}
          </Label>
          <Input
            className="min-h-[42px] rounded-[9px] text-[13px]"
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder={t('invitationEmailPlaceholder')}
            value={email}
            maxLength={191}
            required
            disabled={busy}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-[13px] font-semibold" htmlFor={`${id}-role`}>
            {t('role')}
          </Label>
          <select
            id={`${id}-role`}
            name="role"
            className="min-h-[42px] w-full rounded-[9px] border border-border bg-[var(--field-bg)] px-3 text-[13px] text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-70"
            required
            disabled={busy}
            value={role}
            onChange={(event) => setRole(event.target.value as Exclude<CompanyRole, 'OWNER'> | '')}
          >
            <option value="" disabled>
              {t('selectRole')}
            </option>
            {companyMemberRoleOptions.map((option) => (
              <option key={option} value={option}>
                {t(companyRoleTranslationKey[option])}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-[-4px] flex flex-col items-start justify-between gap-4 min-[801px]:flex-row min-[801px]:items-center">
        <p className="m-0 text-[11px] leading-[1.6] text-muted-foreground">{t(notice)}</p>
        <Button
          type="submit"
          className="min-h-10 w-full px-[15px] min-[801px]:w-auto"
          disabled={busy || !role}
        >
          <Send size={15} />
          {t(submitLabel)}
        </Button>
      </div>
    </form>
  );
}
