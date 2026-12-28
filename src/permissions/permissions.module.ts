import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AccessContextController } from './access-context.controller.js';
import { AccessContextService } from './access-context.service.js';
import { PermissionGuard } from './permission.guard.js';

@Module({
  imports: [PrismaModule],
  controllers: [AccessContextController],
  providers: [AccessContextService, { provide: APP_GUARD, useClass: PermissionGuard }],
})
export class PermissionsModule {}
