import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { LoginDto } from '../../dto/auth/login.dto.js';
import { AuthService } from '../../services/auth/auth.service.js';
import { SessionSignInService } from '../../services/auth/session-sign-in.service.js';

@Controller('auth')
export class LoginController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessionSignIn: SessionSignInService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    const user = await this.auth.login(dto.email, dto.password);
    return { user, csrfToken: await this.sessionSignIn.signIn(req, user.id) };
  }
}
