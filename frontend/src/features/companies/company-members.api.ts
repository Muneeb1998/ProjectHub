import { apiRequest } from '@/lib/api';
import type { CompanyRole } from './company-membership';

export type CompanyMember = {
  id: string;
  name: string;
  email: string;
  role: CompanyRole;
};

type CompanyMembersResponse = {
  members: CompanyMember[];
};

export function getCompanyMembers() {
  return apiRequest<CompanyMembersResponse>('companies/active/members');
}
