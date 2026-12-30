import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import type { CompanyAuthorizedRequest } from '../../authorization/company-authorization-context.js';
import { RequirePermission } from '../../decorators/require-permission.decorator.js';
import { CreateCompanyInvitationDto } from '../../dto/companies/create-company-invitation.dto.js';
import { CreateCompanyDto } from '../../dto/companies/create-company.dto.js';
import { AcceptCompanyInvitationDto } from '../../dto/companies/accept-company-invitation.dto.js';
import { SwitchCompanyDto } from '../../dto/companies/switch-company.dto.js';
import { UpdateCompanyDto } from '../../dto/companies/update-company.dto.js';
import { CompaniesService } from '../../services/companies/companies.service.js';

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

  @Get('active/members')
  @RequirePermission('settings.members.view')
  async listActiveMembers(@Req() req: Request & CompanyAuthorizedRequest) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.listMembersForCompany(companyId);
  }

  @Get('active/invitations')
  @RequirePermission('settings.invitations.view')
  async listActiveInvitations(@Req() req: Request & CompanyAuthorizedRequest) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.listInvitationsForCompany(companyId);
  }

  @Post('active/invitations')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @RequirePermission('settings.invitations.create')
  async inviteToActiveCompany(
    @Body() dto: CreateCompanyInvitationDto,
    @Req() req: Request & CompanyAuthorizedRequest,
  ) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.inviteToCompany(this.userId(req), companyId, dto);
  }

  @Post('active/invitations/:id/resend')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @RequirePermission('settings.invitations.resend')
  async resendActiveInvitation(
    @Param('id', new ParseUUIDPipe({ version: '4' })) invitationId: string,
    @Req() req: Request & CompanyAuthorizedRequest,
  ) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.resendInvitation(companyId, invitationId);
  }

  @Post('active/invitations/:id/revoke')
  @HttpCode(200)
  @RequirePermission('settings.invitations.revoke')
  async revokeActiveInvitation(
    @Param('id', new ParseUUIDPipe({ version: '4' })) invitationId: string,
    @Req() req: Request & CompanyAuthorizedRequest,
  ) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.revokeInvitation(companyId, invitationId);
  }

  @Post('invitations/accept')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async acceptInvitation(@Body() dto: AcceptCompanyInvitationDto, @Req() req: Request) {
    return this.companies.acceptInvitation(this.userId(req), dto.token);
  }

  @Get('active/settings')
  @RequirePermission('settings.company.view')
  async getActiveSettings(@Req() req: Request & CompanyAuthorizedRequest) {
    const companyId = req.companyAuthorization?.companyId;
    if (!companyId) throw new ForbiddenException('permission.denied');
    return this.companies.getSettingsForCompany(companyId);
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
