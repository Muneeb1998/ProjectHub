import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccessContextService } from '../../services/permissions/access-context.service.js';
import type { CompanyAuthorizedRequest } from '../../authorization/company-authorization-context.js';
import { RequirePermission } from '../../decorators/require-permission.decorator.js';
import { UpdateRolePermissionsDto } from '../../dto/permissions/update-role-permissions.dto.js';

@Controller('access')
export class PermissionController {
  constructor(private readonly accessContext: AccessContextService) {}

  @Get('active')
  async active(@Req() request: Request) {
    const userId = request.session.userId;
    if (!userId) throw new UnauthorizedException('auth.sessionExpired');
    return this.accessContext.activeForUser(userId);
  }

  @Get('role-permissions')
  @RequirePermission('settings.roles.view')
  async rolePermissions(@Req() request: Request & CompanyAuthorizedRequest) {
    const userId = request.session.userId;
    const companyId = request.companyAuthorization?.companyId;
    if (!userId) throw new UnauthorizedException('auth.sessionExpired');
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.accessContext.rolePermissionsForOwner(userId, companyId);
  }

  @Patch('role-permissions/:roleKey')
  @RequirePermission('settings.roles.view')
  async updateRolePermissions(
    @Param('roleKey') roleKey: string,
    @Body() dto: UpdateRolePermissionsDto,
    @Req() request: Request & CompanyAuthorizedRequest,
  ) {
    const userId = request.session.userId;
    const companyId = request.companyAuthorization?.companyId;
    if (!userId) throw new UnauthorizedException('auth.sessionExpired');
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.accessContext.updateRolePermissions(userId, companyId, roleKey, dto.permissionKeys);
  }
}
