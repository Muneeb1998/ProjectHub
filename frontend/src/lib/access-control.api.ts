import { apiRequest } from './api';

type ActiveAccessResponse = {
  role: string;
  isCompanyOwner: boolean;
  permissions: string[];
};

export async function getActiveAccessContext(): Promise<{
  role: string;
  isCompanyOwner: boolean;
  permissions: string[];
}> {
  return apiRequest<ActiveAccessResponse>('access/active');
}
