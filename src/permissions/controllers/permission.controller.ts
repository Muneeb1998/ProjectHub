import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { AccessContextService } from '../services/access-context.service.js';
import { RequirePermission } from '../../decorators/require-permission.decorator.js';
import { CurrentCompanyId } from '../../decorators/current-company-id.decorator.js';
import { UpdateRolePermissionsDto } from '../dto/update-role-permissions.dto.js';
import { CurrentUserId } from '../../decorators/current-user-id.decorator.js';

@Controller('access')
export class PermissionController {
  constructor(private readonly accessContext: AccessContextService) {}

  @Get('active')
  async active(@CurrentUserId() userId: string) {
    return this.accessContext.activeForUser(userId);
  }

  @Get('role-permissions')
  @RequirePermission('settings.roles.view')
  async rolePermissions(@CurrentUserId() userId: string, @CurrentCompanyId() companyId: string) {
    return this.accessContext.rolePermissionsForOwner(userId, companyId);
  }

  @Patch('role-permissions/:roleKey')
  @RequirePermission('settings.roles.view')
  async updateRolePermissions(
    @Param('roleKey') roleKey: string,
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUserId() userId: string,
    @CurrentCompanyId() companyId: string,
  ) {
    return this.accessContext.updateRolePermissions(userId, companyId, roleKey, dto.permissionKeys);
  }
}
