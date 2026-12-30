import { Body, Controller, HttpCode, Post, Req, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { TokenDto } from '../../dto/auth/auth.dto.js';
import { AuthService } from '../../services/auth/auth.service.js';

@Controller('auth')
export class EmailVerificationController {
  constructor(private readonly auth: AuthService) {}

  @Post('verify-email')
  @HttpCode(200)
  async verify(@Body() dto: TokenDto) {
    await this.auth.verifyEmail(dto.token);
    return { ok: true };
  }

  @Post('resend-verification')
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async resend(@Req() req: Request) {
    if (!req.session.userId) throw new UnauthorizedException('auth.sessionExpired');
    await this.auth.resend(req.session.userId);
    return { ok: true };
  }
}
