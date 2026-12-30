import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from './mail.service.js';
import type { RegisterDto } from '../../dto/auth/register.dto.js';
import type { UpdateProfileDto } from '../../dto/auth/update-profile.dto.js';

const scrypt = (password: string, salt: string): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key)));
  });
const publicUser = {
  id: true,
  name: true,
  firstName: true,
  lastName: true,
  email: true,
  emailVerifiedAt: true,
  language: true,
  theme: true,
} as const;
const digest = (token: string): string => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  // Comparable password work for unknown addresses prevents a trivial timing shortcut.
  private readonly dummyHash = hash(randomBytes(32).toString('hex'));

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const token = randomBytes(32).toString('hex');
    const password = await hash(dto.password);
    try {
      const user = await this.prisma.user.create({
        data: {
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          name: `${dto.firstName.trim()} ${dto.lastName.trim()}`,
          email: dto.email.trim().toLowerCase(),
          password,
          language: dto.language,
          theme: dto.theme,
          emailVerificationTokenHash: digest(token),
          emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
        select: publicUser,
      });
      // Account remains recoverable through login/resend if mail delivery is unavailable.
      await this.mail.sendLink(user.email, token, 'verify', user.language);
      return user;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('auth.emailExists');
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    let valid = false;
    try {
      if (user?.password.startsWith('scrypt$')) {
        const [, salt, key] = user.password.split('$');
        if (/^[a-f0-9]{32}$/.test(salt || '') && /^[a-f0-9]{128}$/.test(key || '')) {
          const actual = await scrypt(password, salt);
          valid = timingSafeEqual(actual, Buffer.from(key, 'hex'));
        }
      } else {
        valid = await verify(user?.password || (await this.dummyHash), password);
      }
    } catch {
      valid = false;
    }
    if (!user || !valid) throw new UnauthorizedException('auth.invalidCredentials');
    if (user.password.startsWith('scrypt$')) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { password: await hash(password) },
      });
    }
    return this.getUser(user.id);
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUser });
    if (!user) throw new UnauthorizedException('auth.sessionExpired');
    return user;
  }

  async verifyEmail(token: string) {
    const tokenHash = digest(token);
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const user = await tx.user.findFirst({
        where: {
          emailVerificationTokenHash: tokenHash,
          emailVerificationExpiresAt: { gt: now },
          emailVerifiedAt: null,
        },
        select: { id: true, email: true },
      });
      if (!user) throw new BadRequestException('auth.invalidToken');

      const verified = await tx.user.updateMany({
        where: {
          id: user.id,
          emailVerificationTokenHash: tokenHash,
          emailVerificationExpiresAt: { gt: now },
          emailVerifiedAt: null,
        },
        data: {
          emailVerifiedAt: now,
          emailVerificationTokenHash: null,
          emailVerificationExpiresAt: null,
        },
      });
      if (!verified.count) throw new BadRequestException('auth.invalidToken');

      const existingMembership = await tx.companyMembership.findFirst({
        where: { userId: user.id },
        select: { id: true },
      });
      if (existingMembership) return;

      const ownedCompany = await tx.company.findFirst({
        where: { ownerId: user.id },
        select: { id: true },
      });
      if (ownedCompany) return;

      const invitation = await tx.companyInvitation.findFirst({
        where: {
          email: user.email,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, companyId: true, roleId: true },
      });
      if (!invitation) return;

      await tx.companyMembership.create({
        data: {
          companyId: invitation.companyId,
          userId: user.id,
          roleId: invitation.roleId,
        },
      });
      await tx.companyInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: now },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { activeCompanyId: invitation.companyId },
      });
    });
  }

  async resend(id: string): Promise<void> {
    const user = await this.getUser(id);
    if (user.emailVerifiedAt) return;
    const token = randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id },
      data: {
        emailVerificationTokenHash: digest(token),
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    await this.mail.sendLink(user.email, token, 'verify', user.language);
  }

  async forgot(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) return;
    const token = randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetTokenHash: digest(token),
        passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    // Do not reveal account existence through mail delivery errors.
    try {
      await this.mail.sendLink(user.email, token, 'reset', user.language);
    } catch {
      /* User can retry later. */
    }
  }

  async reset(token: string, password: string): Promise<void> {
    const tokenHash = digest(token);
    const passwordHash = await hash(password);
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({
        where: { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { gt: new Date() } },
      });
      if (!user) throw new BadRequestException('auth.invalidToken');
      const claimed = await tx.user.updateMany({
        where: {
          id: user.id,
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: { gt: new Date() },
        },
        data: {
          password: passwordHash,
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
        },
      });
      if (!claimed.count) throw new BadRequestException('auth.invalidToken');
      await tx.session.deleteMany({ where: { data: { contains: user.id } } });
    });
  }

  preferences(id: string, language: string, theme: string) {
    return this.prisma.user.update({
      where: { id },
      data: { language, theme },
      select: publicUser,
    });
  }

  updateProfile(id: string, dto: UpdateProfileDto) {
    const firstName = dto.firstName.trim();
    const lastName = dto.lastName.trim();
    return this.prisma.user.update({
      where: { id },
      data: { firstName, lastName, name: `${firstName} ${lastName}` },
      select: publicUser,
    });
  }
}
