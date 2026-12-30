import { apiRequest } from '@/lib/api';

export type CompanySettings = {
  name: string;
  businessEmail: string | null;
  website: string | null;
  description: string | null;
};

type CompanyRecord = CompanySettings & { id: string };

function toCompanySettings(company: CompanySettings): CompanySettings {
  return {
    name: company.name,
    businessEmail: company.businessEmail,
    website: company.website,
    description: company.description,
  };
}

export async function getActiveCompanySettings(): Promise<CompanySettings> {
  const { company } = await apiRequest<{ company: CompanyRecord }>('companies/active/settings');
  return toCompanySettings(company);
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
