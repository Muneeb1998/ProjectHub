import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, activeCompanyId: true },
    });
    if (!user) throw new UnauthorizedException('auth.sessionExpired');
    let membership = user.activeCompanyId
      ? await this.prisma.companyMembership.findUnique({
          where: { companyId_userId: { companyId: user.activeCompanyId, userId } },
          select: {
            role: { select: { key: true, name: true } },
            company: { select: { id: true, name: true } },
          },
        })
      : null;
    if (!membership) {
      membership = await this.prisma.companyMembership.findFirst({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: {
          role: { select: { key: true, name: true } },
          company: { select: { id: true, name: true } },
        },
      });
      if (!membership) throw new ForbiddenException('company.required');
      await this.prisma.user.update({
        where: { id: userId },
        data: { activeCompanyId: membership.company.id },
      });
    }

    return {
      message: `Welcome to your dashboard, ${user.name}`,
      user: { id: user.id, name: user.name, email: user.email },
      company: membership.company,
      role: membership.role,
      generatedAt: new Date().toISOString(),
    };
  }
}
