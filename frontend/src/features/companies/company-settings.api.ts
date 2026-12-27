import { apiRequest } from '@/lib/api';

export type CompanySettings = {
  name: string;
  businessEmail: string | null;
  website: string | null;
  description: string | null;
};

type CompanyRecord = CompanySettings & { id: string };
type ActiveCompanyResponse = { company: CompanyRecord; role: string };

function toCompanySettings(company: CompanySettings): CompanySettings {
  return {
    name: company.name,
    businessEmail: company.businessEmail,
    website: company.website,
    description: company.description,
  };
}

export async function getActiveCompanySettings(): Promise<{
  company: CompanySettings;
  canEdit: boolean;
}> {
  const { company, role } = await apiRequest<ActiveCompanyResponse>('companies/active');
  return { company: toCompanySettings(company), canEdit: role === 'OWNER' };
}

export async function updateActiveCompanySettings(
  settings: CompanySettings,
): Promise<CompanySettings> {
  const { company } = await apiRequest<{ company: CompanyRecord }>(
    'companies/active/settings',
    'PATCH',
    toCompanySettings(settings),
  );
  return toCompanySettings(company);
}
