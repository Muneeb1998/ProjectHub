import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCompanyDto } from './dto/create-company.dto.js';
import type { UpdateCompanyDto } from './dto/update-company.dto.js';

const defaultRoles = [
  { key: 'OWNER', name: 'Owner' },
  { key: 'ADMIN', name: 'Admin' },
  { key: 'MANAGER', name: 'Manager' },
  { key: 'MEMBER', name: 'Member' },
] as const;

@Injectable()
export class CompaniesService {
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
        role: { select: { key: true } },
        company: {
          select: { id: true, name: true, businessEmail: true, website: true, description: true },
        },
      },
    });
    if (!membership) throw new NotFoundException('company.notFound');
    return { company: membership.company, role: membership.role.key };
  }

  async updateActiveForOwner(userId: string, dto: UpdateCompanyDto) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { activeCompanyId: true },
      });
      if (!user?.activeCompanyId) throw new NotFoundException('company.required');

      const membership = await tx.companyMembership.findUnique({
        where: { companyId_userId: { companyId: user.activeCompanyId, userId } },
        select: { role: { select: { key: true } } },
      });
      if (!membership) throw new NotFoundException('company.notFound');
      if (membership.role.key !== 'OWNER')
        throw new ForbiddenException('company.settingsForbidden');

      const company = await tx.company.update({
        where: { id: user.activeCompanyId },
        data: {
          name: dto.name.trim(),
          businessEmail: dto.businessEmail?.trim().toLowerCase() || null,
          website: dto.website?.trim() || null,
          description: dto.description?.trim() || null,
        },
        select: { id: true, name: true, businessEmail: true, website: true, description: true },
      });
      return { company };
    });
  }

  async listForUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        activeCompanyId: true,
        memberships: {
          orderBy: { createdAt: 'asc' },
          select: {
            role: { select: { key: true, name: true } },
            company: { select: { id: true, name: true, businessEmail: true } },
          },
        },
      },
    });
    if (!user) throw new ForbiddenException('auth.sessionExpired');

    const activeMembership = user.memberships.find(
      ({ company }) => company.id === user.activeCompanyId,
    );
    const activeCompanyId = activeMembership?.company.id ?? user.memberships[0]?.company.id ?? null;
    if (activeCompanyId !== user.activeCompanyId) {
      await this.prisma.user.update({ where: { id: userId }, data: { activeCompanyId } });
    }

    return {
      activeCompanyId,
      companies: user.memberships.map(({ company, role }) => ({ company, role })),
    };
  }

  async createForUser(userId: string, dto: CreateCompanyDto) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { emailVerifiedAt: true },
      });
      if (!user) throw new ForbiddenException('auth.sessionExpired');
      if (!user.emailVerifiedAt) throw new ForbiddenException('company.emailVerificationRequired');

      const company = await tx.company.create({
        data: {
          name: dto.name.trim(),
          businessEmail: dto.businessEmail?.trim().toLowerCase() || null,
          description: dto.description?.trim() || null,
          website: dto.website?.trim() || null,
          ownerId: userId,
        },
        select: { id: true, name: true, businessEmail: true },
      });
      const roles = await Promise.all(
        defaultRoles.map((role) =>
          tx.companyRole.create({ data: { ...role, companyId: company.id } }),
        ),
      );
      const ownerRole = roles.find(({ key }) => key === 'OWNER');
      if (!ownerRole) throw new Error('Default company Owner role was not created');
      await tx.companyMembership.create({
        data: { companyId: company.id, userId, roleId: ownerRole.id },
      });
      await tx.user.update({ where: { id: userId }, data: { activeCompanyId: company.id } });

      return {
        activeCompanyId: company.id,
        company,
        role: { key: ownerRole.key, name: ownerRole.name },
      };
    });
  }

  async switchActive(userId: string, companyId: string) {
    const membership = await this.prisma.companyMembership.findUnique({
      where: { companyId_userId: { companyId, userId } },
      select: { companyId: true },
    });
    if (!membership) throw new NotFoundException('company.notFound');
    await this.prisma.user.update({ where: { id: userId }, data: { activeCompanyId: companyId } });
    return { activeCompanyId: companyId };
  }
}
