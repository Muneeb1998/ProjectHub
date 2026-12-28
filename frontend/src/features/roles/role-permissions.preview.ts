export type CompanyRoleKey = 'OWNER' | 'ADMIN' | 'MANAGER' | 'MEMBER';

export type CompanyPermissionKey =
  | 'settings.company.update'
  | 'settings.invitations.view'
  | 'settings.invitations.create'
  | 'settings.invitations.resend'
  | 'settings.invitations.revoke'
  | 'settings.roles.view'
  | 'settings.members.view'
  | 'settings.members.remove'
  | 'settings.members.change_role';

export const permissionGroups = [
  {
    key: 'company',
    title: 'permissionGroupCompany',
    permissions: [
      {
        key: 'settings.company.update',
        label: 'permissionCompanyUpdate',
        description: 'permissionCompanyUpdateDescription',
      },
    ],
  },
  {
    key: 'invitations',
    title: 'permissionGroupInvitations',
    permissions: [
      {
        key: 'settings.invitations.view',
        label: 'permissionInvitationsView',
        description: 'permissionInvitationsViewDescription',
      },
      {
        key: 'settings.invitations.create',
        label: 'permissionInvitationsCreate',
        description: 'permissionInvitationsCreateDescription',
      },
      {
        key: 'settings.invitations.resend',
        label: 'permissionInvitationsResend',
        description: 'permissionInvitationsResendDescription',
      },
      {
        key: 'settings.invitations.revoke',
        label: 'permissionInvitationsRevoke',
        description: 'permissionInvitationsRevokeDescription',
      },
    ],
  },
  {
    key: 'roles',
    title: 'permissionGroupRoles',
    permissions: [
      {
        key: 'settings.roles.view',
        label: 'permissionRolesView',
        description: 'permissionRolesViewDescription',
      },
    ],
  },
  {
    key: 'members',
    title: 'permissionGroupMembers',
    permissions: [
      {
        key: 'settings.members.view',
        label: 'permissionMembersView',
        description: 'permissionMembersViewDescription',
      },
      {
        key: 'settings.members.remove',
        label: 'permissionMembersRemove',
        description: 'permissionMembersRemoveDescription',
      },
      {
        key: 'settings.members.change_role',
        label: 'permissionMembersChangeRole',
        description: 'permissionMembersChangeRoleDescription',
      },
    ],
  },
] as const;

export const roleChoices = [
  { key: 'OWNER', label: 'roleOwner', description: 'roleOwnerDescription', icon: 'crown' },
  { key: 'ADMIN', label: 'roleAdmin', description: 'roleAdminDescription', icon: 'shield' },
  {
    key: 'MANAGER',
    label: 'roleManager',
    description: 'roleManagerDescription',
    icon: 'briefcase',
  },
  { key: 'MEMBER', label: 'roleMember', description: 'roleMemberDescription', icon: 'users' },
] as const satisfies ReadonlyArray<{
  key: CompanyRoleKey;
  label: string;
  description: string;
  icon: string;
}>;

const allPermissionKeys = permissionGroups.flatMap((group) =>
  group.permissions.map((permission) => permission.key),
) as CompanyPermissionKey[];

// Layout-only sample grants. These are not persisted defaults or policy decisions.
export const previewRoleGrants: Record<CompanyRoleKey, CompanyPermissionKey[]> = {
  OWNER: allPermissionKeys,
  ADMIN: [
    'settings.invitations.view',
    'settings.invitations.create',
    'settings.invitations.resend',
    'settings.invitations.revoke',
    'settings.members.view',
  ],
  MANAGER: ['settings.members.view'],
  MEMBER: [],
};
