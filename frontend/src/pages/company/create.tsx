import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Notice } from '@/components/auth/notice';
import { apiRequest, ApiError } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function CompanySetupPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest('companies', 'POST', {
        name: form.get('name'),
        businessEmail: form.get('businessEmail') || undefined,
        description: form.get('description') || undefined,
        website: form.get('website') || undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.code : 'networkError');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      <div className="form-symbol">
        <span>
          <Building2 size={21} />
        </span>
      </div>
      <h2 className="form-title">{t('companySetupTitle')}</h2>
      <p className="form-subtitle">{t('companySetupText')}</p>
      {error && <Notice message={t(error)} error />}
      <form className="auth-form" onSubmit={submit} aria-busy={busy}>
        <div className="field-group">
          <Label htmlFor="company-name">{t('companyName')}</Label>
          <Input id="company-name" name="name" maxLength={150} required />
        </div>
        <div className="field-group">
          <Label htmlFor="business-email">{t('businessEmail')}</Label>
          <Input id="business-email" name="businessEmail" type="email" maxLength={191} />
        </div>
        <div className="field-group">
          <Label htmlFor="company-website">{t('companyWebsite')}</Label>
          <Input
            id="company-website"
            name="website"
            type="url"
            maxLength={2048}
            placeholder="https://"
          />
        </div>
        <div className="field-group">
          <Label htmlFor="company-description">{t('companyDescription')}</Label>
          <textarea
            id="company-description"
            name="description"
            maxLength={5000}
            className="company-description-input"
          />
        </div>
        <Button type="submit" className="submit-button" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" size={17} /> : null}
          {t(busy ? 'pending' : 'createCompany')}
          {!busy && <ArrowRight size={17} />}
        </Button>
      </form>
    </div>
  );
}
