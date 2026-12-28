import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { CompaniesModule } from './companies/companies.module.js';
import { PermissionsModule } from './permissions/permissions.module.js';

@Module({
  imports: [PrismaModule, AuthModule, DashboardModule, CompaniesModule, PermissionsModule],
  controllers: [AppController],
})
export class AppModule {}
