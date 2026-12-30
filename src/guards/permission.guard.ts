import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CompanyAuthorizedRequest } from '../authorization/company-authorization-context.js';
import { getSessionUserId } from '../decorators/current-user-id.decorator.js';
import { REQUIRED_PERMISSION_METADATA } from '../decorators/require-permission.decorator.js';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<string>(
      REQUIRED_PERMISSION_METADATA,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredPermission) return true;

    const request = context.switchToHttp().getRequest<Request & CompanyAuthorizedRequest>();
    const userId = getSessionUserId(request);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeCompanyId: true },
    });
    if (!user) throw new UnauthorizedException('auth.sessionExpired');

    const companyId = user.activeCompanyId;
    if (!companyId) throw new NotFoundException('company.required');

    const membership = await this.prisma.companyMembership.findUnique({
      where: {
        companyId_userId: {
          companyId,
          userId,
        },
      },
      select: {
        company: { select: { ownerId: true } },
        role: {
          select: {
            id: true,
            key: true,
          },
        },
      },
    });
    if (!membership) throw new NotFoundException('company.notFound');
    if (membership.company.ownerId === userId) {
      request.companyAuthorization = {
        companyId,
        permissionKey: requiredPermission,
      };
      return true;
    }
    const permissionAssignment = await this.prisma.companyRolePermission.findFirst({
      where: {
        companyId,
        roleId: membership.role.id,
        permission: { key: requiredPermission },
      },
      select: { id: true },
    });
    if (!permissionAssignment) {
      throw new ForbiddenException('permission.denied');
    }

    request.companyAuthorization = {
      companyId,
      permissionKey: requiredPermission,
    };
    return true;
  }
}
