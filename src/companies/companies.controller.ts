import { Body, Controller, Get, Patch, Post, Req, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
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
    const userId = this.userId(req);
    const result = await this.companies.listForUser(userId);
    req.session.activeCompanyId = result.activeCompanyId ?? undefined;
    return result;
  }

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async create(@Body() dto: CreateCompanyDto, @Req() req: Request) {
    const result = await this.companies.createForUser(this.userId(req), dto);
    req.session.activeCompanyId = result.activeCompanyId;
    return result;
  }

  @Patch('active')
  async switchActive(@Body() dto: SwitchCompanyDto, @Req() req: Request) {
    const userId = this.userId(req);
    const result = await this.companies.switchActive(userId, dto.companyId);
    req.session.activeCompanyId = result.activeCompanyId;
    return result;
  }

  @Get('active')
  async active(@Req() req: Request) {
    return this.companies.activeForUser(this.userId(req));
  }

  @Patch('active/settings')
  async updateActive(@Body() dto: UpdateCompanyDto, @Req() req: Request) {
    return this.companies.updateActiveForOwner(this.userId(req), dto);
  }
}
