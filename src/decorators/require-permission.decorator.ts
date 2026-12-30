import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSION_METADATA = 'required-permission';

export function RequirePermission(permissionKey: string) {
  return SetMetadata(REQUIRED_PERMISSION_METADATA, permissionKey);
}
