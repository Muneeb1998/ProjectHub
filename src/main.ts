import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import session from 'express-session';
import helmet from 'helmet';
import { PrismaService } from './prisma/prisma.service.js';
import { PrismaSessionStore } from './auth/session.store.js';
import { csrfProtection } from './auth/security.js';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  app.setGlobalPrefix('api');
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('SESSION_SECRET must contain at least 32 characters');
  app.use(helmet());
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.locals.requestId = randomUUID();
    response.setHeader('X-Request-Id', response.locals.requestId as string);
    next();
  });
  app.useGlobalFilters(new HttpExceptionFilter());
  app.use(
    session({
      name: 'projecthub.sid',
      secret,
      store: new PrismaSessionStore(app.get(PrismaService)),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 8 * 60 * 60 * 1000,
      },
    }),
  );
  app.use(csrfProtection);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: false,
      exceptionFactory: (errors) =>
        new BadRequestException({
          message: 'validation.failed',
          errors: Object.fromEntries(
            errors.map((error) => [
              error.property,
              Object.values(error.constraints || {})[0] || 'validation.failed',
            ]),
          ),
        }),
    }),
  );
  const port = Number(process.env.PORT || 3000);
  await app.listen(port, '0.0.0.0');
  console.log(`NestJS server listening on port ${port}`);
}

bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
