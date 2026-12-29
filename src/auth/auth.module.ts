import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { MailService } from './mail.service.js';
import { RegistrationController } from './registration.controller.js';
import { LoginController } from './login.controller.js';
import { EmailVerificationController } from './email-verification.controller.js';
import { SessionSignInService } from './session-sign-in.service.js';

@Module({
  imports: [PrismaModule, ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }])],
  controllers: [
    AuthController,
    RegistrationController,
    LoginController,
    EmailVerificationController,
  ],
  providers: [
    AuthService,
    MailService,
    SessionSignInService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
  exports: [MailService],
})
export class AuthModule {}
