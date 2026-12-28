import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Patch,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import type { CompanyAuthorizedRequest } from '../permissions/company-authorization-context.js';
import { RequirePermission } from '../permissions/require-permission.decorator.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';
import { SwitchCompanyDto } from './dto/switch-company.dto.js';
import { UpdateCompanyDto } from './dto/update-company.dto.js';
import { CompaniesService } from './companies.service.js';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  private userId(req: Request): string {
    if (!req.session.userId) throw new UnauthorizedException('auth.sessionExpired');
    return req.session.userId;
  }

  @Get()
  async list(@Req() req: Request) {
    return this.companies.listForUser(this.userId(req));
  }

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async create(@Body() dto: CreateCompanyDto, @Req() req: Request) {
    return this.companies.createForUser(this.userId(req), dto);
  }

  @Patch('active')
  async switchActive(@Body() dto: SwitchCompanyDto, @Req() req: Request) {
    const userId = this.userId(req);
    return this.companies.switchActive(userId, dto.companyId);
  }

  @Patch('active/settings')
  @RequirePermission('settings.company.update')
  async updateActive(
    @Body() dto: UpdateCompanyDto,
    @Req() req: Request & CompanyAuthorizedRequest,
  ) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.updateForCompanyUser(this.userId(req), companyId, dto);
  }
}
