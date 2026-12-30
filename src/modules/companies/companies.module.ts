import { Module } from '@nestjs/common';
import { AuthModule } from '../auth.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { CompaniesController } from '../../controllers/companies/companies.controller.js';
import { CompaniesService } from '../../services/companies/companies.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [CompaniesController],
  providers: [CompaniesService],
})
export class CompaniesModule {}
