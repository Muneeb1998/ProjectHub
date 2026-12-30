import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from '../controllers/auth/auth.controller.js';
import { EmailVerificationController } from '../controllers/auth/email-verification.controller.js';
import { LoginController } from '../controllers/auth/login.controller.js';
import { RegistrationController } from '../controllers/auth/registration.controller.js';
import { AuthService } from '../services/auth/auth.service.js';
import { MailService } from '../services/auth/mail.service.js';
import { SessionSignInService } from '../services/auth/session-sign-in.service.js';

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
