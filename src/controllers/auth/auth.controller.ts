import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { randomBytes } from 'node:crypto';
import { AuthService } from '../../services/auth/auth.service.js';
import { EmailDto, PreferencesDto, ResetDto } from '../../dto/auth/auth.dto.js';
import { UpdateProfileDto } from '../../dto/auth/update-profile.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  private userId(req: Request): string {
    if (!req.session.userId) throw new UnauthorizedException('auth.sessionExpired');
    return req.session.userId;
  }

  @Get('csrf')
  csrf(@Req() req: Request) {
    req.session.csrfToken ||= randomBytes(32).toString('hex');
    return { csrfToken: req.session.csrfToken };
  }

  @Get('me')
  async me(@Req() req: Request) {
    return { user: await this.auth.getUser(this.userId(req)) };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request) {
    await new Promise<void>((resolve, reject) =>
      req.session.destroy((error) => (error ? reject(error) : resolve())),
    );
    req.res?.clearCookie('projecthub.sid', { path: '/' });
    return { ok: true };
  }

  @Post('forgot-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async forgot(@Body() dto: EmailDto) {
    await this.auth.forgot(dto.email);
    return { ok: true };
  }

  @Post('reset-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async reset(@Body() dto: ResetDto) {
    await this.auth.reset(dto.token, dto.password);
    return { ok: true };
  }

  @Patch('preferences')
  preferences(@Body() dto: PreferencesDto, @Req() req: Request) {
    return this.auth
      .preferences(this.userId(req), dto.language, dto.theme)
      .then((user) => ({ user }));
  }

  @Patch('profile')
  async updateProfile(@Body() dto: UpdateProfileDto, @Req() req: Request) {
    const user = await this.auth.updateProfile(this.userId(req), dto);
    return { user };
  }
}
