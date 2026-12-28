import { apiRequest } from './api';
import type { CompanySettings } from '@/features/companies/company-settings.api';

type ActiveAccessResponse = {
  company: CompanySettings & { id: string };
  role: string;
  permissions: string[];
};

export async function getActiveAccessContext(): Promise<{
  company: CompanySettings;
  role: string;
  permissions: string[];
}> {
  const { company, role, permissions } = await apiRequest<ActiveAccessResponse>('access/active');
  return {
    company: {
      name: company.name,
      businessEmail: company.businessEmail,
      website: company.website,
      description: company.description,
    },
    role,
    permissions,
  };
}
