import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SessionSignInService {
  constructor(private readonly prisma: PrismaService) {}

  async signIn(req: Request, id: string): Promise<string> {
    await new Promise<void>((resolve, reject) =>
      req.session.regenerate((error) => (error ? reject(error) : resolve())),
    );
    req.session.userId = id;
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { activeCompanyId: true },
    });
    const membership = user?.activeCompanyId
      ? await this.prisma.companyMembership.findUnique({
          where: { companyId_userId: { companyId: user.activeCompanyId, userId: id } },
          select: { companyId: true },
        })
      : null;
    req.session.activeCompanyId = membership?.companyId;
    if (user?.activeCompanyId && !membership) {
      await this.prisma.user.update({ where: { id }, data: { activeCompanyId: null } });
    }
    req.session.csrfToken = randomBytes(32).toString('hex');
    await new Promise<void>((resolve, reject) =>
      req.session.save((error) => (error ? reject(error) : resolve())),
    );
    return req.session.csrfToken;
  }
}
