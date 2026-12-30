import { apiRequest } from '@/lib/api';
import { type CompanyPermissionKey, type CompanyRoleKey } from '../role-permissions.preview';

type RolePermissionsResponse = {
  rolePermissions: Partial<Record<CompanyRoleKey, CompanyPermissionKey[]>>;
};

export async function getCompanyRolePermissions(): Promise<
  Record<CompanyRoleKey, CompanyPermissionKey[]>
> {
  const { rolePermissions } = await apiRequest<RolePermissionsResponse>('access/role-permissions');
  return {
    OWNER: [],
    ADMIN: [],
    MANAGER: [],
    MEMBER: [],
    ...rolePermissions,
  };
}

export function updateCompanyRolePermissions(
  roleKey: CompanyRoleKey,
  permissionKeys: CompanyPermissionKey[],
) {
  return apiRequest<{ role: string; permissionKeys: CompanyPermissionKey[] }>(
    `access/role-permissions/${roleKey}`,
    'PATCH',
    { permissionKeys },
  );
}
