import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionController } from './controllers/permission.controller.js';
import { AccessContextService } from './services/access-context.service.js';
import { PermissionGuard } from '../guards/permission.guard.js';

@Module({
  imports: [PrismaModule],
  controllers: [PermissionController],
  providers: [AccessContextService, { provide: APP_GUARD, useClass: PermissionGuard }],
})
export class PermissionsModule {}
