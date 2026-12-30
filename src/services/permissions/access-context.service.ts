import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AccessContextService {
  constructor(private readonly prisma: PrismaService) {}

  async activeForUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeCompanyId: true },
    });
    if (!user?.activeCompanyId) throw new NotFoundException('company.required');

    const membership = await this.prisma.companyMembership.findUnique({
      where: { companyId_userId: { companyId: user.activeCompanyId, userId } },
      select: {
        company: { select: { ownerId: true } },
        role: {
          select: {
            key: true,
            permissionAssignments: {
              where: { companyId: user.activeCompanyId },
              select: { permission: { select: { key: true } } },
            },
          },
        },
      },
    });
    if (!membership) throw new NotFoundException('company.notFound');

    const permissions =
      membership.company.ownerId === userId
        ? (await this.prisma.permission.findMany({ select: { key: true } })).map(({ key }) => key)
        : membership.role.permissionAssignments.map(({ permission }) => permission.key);

    return {
      role: membership.role.key,
      isCompanyOwner: membership.company.ownerId === userId,
      permissions,
    };
  }

  async rolePermissionsForOwner(userId: string, companyId: string) {
    await this.assertOwner(userId, companyId);
    const roles = await this.prisma.companyRole.findMany({
      where: { companyId },
      orderBy: { key: 'asc' },
      select: {
        key: true,
        permissionAssignments: {
          where: { companyId },
          select: { permission: { select: { key: true } } },
        },
      },
    });
    return {
      rolePermissions: Object.fromEntries(
        roles.map(({ key, permissionAssignments }) => [
          key,
          permissionAssignments.map(({ permission }) => permission.key),
        ]),
      ),
    };
  }

  async updateRolePermissions(
    userId: string,
    companyId: string,
    roleKey: string,
    permissionKeys: string[],
  ) {
    if (!['OWNER', 'ADMIN', 'MANAGER', 'MEMBER'].includes(roleKey)) {
      throw new BadRequestException('validation.rolePermissionTarget');
    }

    return this.prisma.$transaction(async (tx) => {
      await this.assertOwner(userId, companyId, tx);
      const role = await tx.companyRole.findFirst({
        where: { companyId, key: roleKey },
        select: { id: true, key: true },
      });
      if (!role) throw new NotFoundException('company.roleNotFound');

      const permissions = await tx.permission.findMany({
        where: { key: { in: permissionKeys } },
        select: { id: true, key: true },
      });
      if (permissions.length !== permissionKeys.length) {
        throw new BadRequestException('validation.permissionKeys');
      }

      await tx.companyRolePermission.deleteMany({ where: { companyId, roleId: role.id } });
      if (permissions.length > 0) {
        await tx.companyRolePermission.createMany({
          data: permissions.map(({ id }) => ({ companyId, roleId: role.id, permissionId: id })),
        });
      }

      return { role: role.key, permissionKeys: permissions.map(({ key }) => key) };
    });
  }

  private async assertOwner(
    userId: string,
    companyId: string,
    database: Pick<PrismaService, 'companyMembership'> = this.prisma,
  ) {
    const membership = await database.companyMembership.findUnique({
      where: { companyId_userId: { companyId, userId } },
      select: { company: { select: { ownerId: true } } },
    });
    if (!membership) throw new NotFoundException('company.notFound');
    if (membership.company.ownerId !== userId) {
      throw new ForbiddenException('permission.denied');
    }
  }
}
