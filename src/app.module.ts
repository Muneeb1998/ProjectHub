import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './modules/auth.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { CompaniesModule } from './modules/companies/companies.module.js';
import { PermissionsModule } from './modules/permissions/permissions.module.js';

@Module({
  imports: [PrismaModule, AuthModule, DashboardModule, CompaniesModule, PermissionsModule],
  controllers: [AppController],
})
export class AppModule {}
