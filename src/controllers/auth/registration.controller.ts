import { Body, Controller, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { RegisterDto } from '../../dto/auth/register.dto.js';
import { AuthService } from '../../services/auth/auth.service.js';
import { SessionSignInService } from '../../services/auth/session-sign-in.service.js';

@Controller('auth')
export class RegistrationController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessionSignIn: SessionSignInService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    const user = await this.auth.register(dto);
    return { user, csrfToken: await this.sessionSignIn.signIn(req, user.id) };
  }
}
