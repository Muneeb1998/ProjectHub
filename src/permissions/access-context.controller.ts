import { Controller, Get, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AccessContextService } from './access-context.service.js';

@Controller('access')
export class AccessContextController {
  constructor(private readonly accessContext: AccessContextService) {}

  @Get('active')
  async active(@Req() request: Request) {
    const userId = request.session.userId;
    if (!userId) throw new UnauthorizedException('auth.sessionExpired');
    return this.accessContext.activeForUser(userId);
  }
}
