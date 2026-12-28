import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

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
        role: {
          select: {
            key: true,
            permissionAssignments: {
              where: { companyId: user.activeCompanyId },
              select: { permission: { select: { key: true } } },
            },
          },
        },
        company: {
          select: { id: true, name: true, businessEmail: true, website: true, description: true },
        },
      },
    });
    if (!membership) throw new NotFoundException('company.notFound');

    const permissions =
      membership.role.key === 'OWNER'
        ? (await this.prisma.permission.findMany({ select: { key: true } })).map(({ key }) => key)
        : membership.role.permissionAssignments.map(({ permission }) => permission.key);

    return { company: membership.company, role: membership.role.key, permissions };
  }
}
