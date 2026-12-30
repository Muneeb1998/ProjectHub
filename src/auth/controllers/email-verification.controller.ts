import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { TokenDto } from '../dto/auth.dto.js';
import { AuthService } from '../services/auth.service.js';
import { CurrentUserId } from '../../decorators/current-user-id.decorator.js';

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
  async resend(@CurrentUserId() userId: string) {
    await this.auth.resend(userId);
    return { ok: true };
  }
}
