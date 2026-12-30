import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { MailService } from '../auth/mail.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateCompanyInvitationDto } from '../../dto/companies/create-company-invitation.dto.js';
import type { CreateCompanyDto } from '../../dto/companies/create-company.dto.js';
import type { UpdateCompanyDto } from '../../dto/companies/update-company.dto.js';

const defaultRoles = [
  { key: 'OWNER', name: 'Owner' },
  { key: 'ADMIN', name: 'Admin' },
  { key: 'MANAGER', name: 'Manager' },
  { key: 'MEMBER', name: 'Member' },
] as const;

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async listMembersForCompany(companyId: string) {
    const memberships = await this.prisma.companyMembership.findMany({
      where: { companyId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: {
        user: { select: { id: true, name: true, email: true } },
        role: { select: { key: true } },
      },
    });

    return {
      members: memberships.map(({ user, role }) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: role.key,
      })),
    };
  }

  async listInvitationsForCompany(companyId: string) {
    const invitations = await this.prisma.companyInvitation.findMany({
      where: {
        companyId,
        acceptedAt: null,
        revokedAt: null,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        email: true,
        expiresAt: true,
        role: { select: { key: true } },
      },
    });

    return { invitations };
  }

  async getSettingsForCompany(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      select: { id: true, name: true, businessEmail: true, website: true, description: true },
    });
    if (!company) throw new NotFoundException('company.notFound');
    return { company };
  }

  async acceptInvitation(userId: string, token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { email: true, emailVerifiedAt: true },
      });
      if (!user) throw new UnauthorizedException('auth.sessionExpired');
      if (!user.emailVerifiedAt) throw new ForbiddenException('company.emailVerificationRequired');

      const invitation = await tx.companyInvitation.findFirst({
        where: {
          tokenHash,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        select: { id: true, email: true, companyId: true, roleId: true },
      });
      if (!invitation) throw new BadRequestException('company.invitationInvalid');
      if (invitation.email !== user.email) {
        throw new ForbiddenException('company.invitationEmailMismatch');
      }

      const claimed = await tx.companyInvitation.updateMany({
        where: {
          id: invitation.id,
          tokenHash,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { acceptedAt: now },
      });
      if (!claimed.count) throw new BadRequestException('company.invitationInvalid');

      const membership = await tx.companyMembership.findUnique({
        where: {
          companyId_userId: {
            companyId: invitation.companyId,
            userId,
          },
        },
        select: { id: true },
      });
      if (!membership) {
        await tx.companyMembership.create({
          data: {
            companyId: invitation.companyId,
            userId,
            roleId: invitation.roleId,
          },
        });
      }

      await tx.user.update({
        where: { id: userId },
        data: { activeCompanyId: invitation.companyId },
      });

      return { activeCompanyId: invitation.companyId };
    });
  }

  async inviteToCompany(userId: string, companyId: string, dto: CreateCompanyInvitationDto) {
    const email = dto.email.trim().toLowerCase();
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    let invitation;
    try {
      invitation = await this.prisma.$transaction(
        async (tx) => {
          const company = await tx.company.findUnique({
            where: { id: companyId },
            select: { name: true },
          });
          if (!company) throw new NotFoundException('company.notFound');

          const existingMember = await tx.companyMembership.findFirst({
            where: { companyId, user: { email } },
            select: { id: true },
          });
          if (existingMember) throw new ConflictException('company.memberAlreadyExists');

          const pendingInvitation = await tx.companyInvitation.findFirst({
            where: {
              companyId,
              email,
              acceptedAt: null,
              revokedAt: null,
              expiresAt: { gt: new Date() },
            },
            select: { id: true },
          });
          if (pendingInvitation) {
            throw new ConflictException('company.invitationAlreadyPending');
          }

          const role = await tx.companyRole.findFirst({
            where: { companyId, key: dto.role },
            select: { id: true },
          });
          if (!role) throw new BadRequestException('validation.invitationRole');

          return tx.companyInvitation.create({
            data: {
              companyId,
              email,
              roleId: role.id,
              invitedById: userId,
              tokenHash,
              expiresAt,
            },
            select: {
              id: true,
              email: true,
              expiresAt: true,
              role: { select: { key: true, name: true } },
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('company.invitationAlreadyPending');
      }
      throw error;
    }

    try {
      const recipient = await this.prisma.user.findUnique({
        where: { email },
        select: { language: true },
      });
      await this.mail.sendLink(email, token, 'invite', recipient?.language ?? 'de');
    } catch (error) {
      await this.prisma.companyInvitation.deleteMany({ where: { id: invitation.id } });
      throw error;
    }

    return {
      invitation: {
        id: invitation.id,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
        role: invitation.role,
      },
    };
  }

  async resendInvitation(companyId: string, invitationId: string) {
    const invitation = await this.prisma.companyInvitation.findFirst({
      where: { id: invitationId, companyId, acceptedAt: null, revokedAt: null },
      select: { id: true, email: true, tokenHash: true, expiresAt: true },
    });
    if (!invitation) throw new NotFoundException('company.invitationNotFound');

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const updated = await this.prisma.companyInvitation.updateMany({
      where: {
        id: invitationId,
        companyId,
        tokenHash: invitation.tokenHash,
        acceptedAt: null,
        revokedAt: null,
      },
      data: { tokenHash, expiresAt },
    });
    if (!updated.count) throw new NotFoundException('company.invitationNotFound');

    try {
      const recipient = await this.prisma.user.findUnique({
        where: { email: invitation.email },
        select: { language: true },
      });
      await this.mail.sendLink(invitation.email, token, 'invite', recipient?.language ?? 'de');
    } catch (error) {
      await this.prisma.companyInvitation.updateMany({
        where: { id: invitationId, companyId, tokenHash, acceptedAt: null, revokedAt: null },
        data: { tokenHash: invitation.tokenHash, expiresAt: invitation.expiresAt },
      });
      throw error;
    }

    return { invitation: { id: invitation.id, email: invitation.email, expiresAt } };
  }

  async revokeInvitation(companyId: string, invitationId: string) {
    const result = await this.prisma.companyInvitation.updateMany({
      where: { id: invitationId, companyId, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!result.count) throw new NotFoundException('company.invitationNotFound');
    return { revoked: true };
  }

  async updateForCompanyUser(userId: string, companyId: string, dto: UpdateCompanyDto) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { activeCompanyId: true },
      });
      if (!user) throw new ForbiddenException('auth.sessionExpired');
      if (!user.activeCompanyId) throw new NotFoundException('company.required');
      if (user.activeCompanyId !== companyId) throw new NotFoundException('company.notFound');

      const membership = await tx.companyMembership.findUnique({
        where: { companyId_userId: { companyId, userId } },
        select: { id: true },
      });
      if (!membership) throw new NotFoundException('company.notFound');

      const company = await tx.company.update({
        where: { id: companyId },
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
