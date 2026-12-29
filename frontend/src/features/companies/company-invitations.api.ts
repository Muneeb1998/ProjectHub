import { apiRequest } from '@/lib/api';
import type { CompanyRole } from './company-membership';

export type CreateCompanyInvitationInput = {
  email: string;
  role: Exclude<CompanyRole, 'OWNER'>;
};

export type CompanyInvitation = {
  id: string;
  email: string;
  expiresAt: string;
  role: { key: Exclude<CompanyRole, 'OWNER'> };
};

type CreateCompanyInvitationResponse = {
  invitation: CompanyInvitation;
};

type CompanyInvitationsResponse = {
  invitations: CompanyInvitation[];
};

type AcceptCompanyInvitationResponse = {
  activeCompanyId: string;
};

export function getCompanyInvitations() {
  return apiRequest<CompanyInvitationsResponse>('companies/active/invitations');
}

export function createCompanyInvitation(input: CreateCompanyInvitationInput) {
  return apiRequest<CreateCompanyInvitationResponse>('companies/active/invitations', 'POST', input);
}

export function resendCompanyInvitation(invitationId: string) {
  return apiRequest<CreateCompanyInvitationResponse>(
    `companies/active/invitations/${invitationId}/resend`,
    'POST',
  );
}

export function revokeCompanyInvitation(invitationId: string) {
  return apiRequest<{ revoked: true }>(
    `companies/active/invitations/${invitationId}/revoke`,
    'POST',
  );
}

export function acceptCompanyInvitation(token: string) {
  return apiRequest<AcceptCompanyInvitationResponse>('companies/invitations/accept', 'POST', {
    token,
  });
}
