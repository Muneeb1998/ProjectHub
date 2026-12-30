export type CompanyRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'MEMBER';

export const companyMemberRoleOptions: Exclude<CompanyRole, 'OWNER'>[] = [
  'ADMIN',
  'MANAGER',
  'MEMBER',
];

export const companyRoleTranslationKey: Record<CompanyRole, string> = {
  OWNER: 'companyRoleOwner',
  ADMIN: 'invitationRoleAdmin',
  MANAGER: 'invitationRoleManager',
  MEMBER: 'invitationRoleMember',
};
