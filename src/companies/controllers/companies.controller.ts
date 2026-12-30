import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RequirePermission } from '../../decorators/require-permission.decorator.js';
import { CurrentCompanyId } from '../../decorators/current-company-id.decorator.js';
import { CreateCompanyInvitationDto } from '../dto/create-company-invitation.dto.js';
import { CreateCompanyDto } from '../dto/create-company.dto.js';
import { AcceptCompanyInvitationDto } from '../dto/accept-company-invitation.dto.js';
import { SwitchCompanyDto } from '../dto/switch-company.dto.js';
import { UpdateCompanyDto } from '../dto/update-company.dto.js';
import { CompaniesService } from '../services/companies.service.js';
import { CurrentUserId } from '../../decorators/current-user-id.decorator.js';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get()
  async list(@CurrentUserId() userId: string) {
    return this.companies.listForUser(userId);
  }

  @Get('active/members')
  @RequirePermission('settings.members.view')
  async listActiveMembers(@CurrentCompanyId() companyId: string) {
    return this.companies.listMembersForCompany(companyId);
  }

  @Get('active/invitations')
  @RequirePermission('settings.invitations.view')
  async listActiveInvitations(@CurrentCompanyId() companyId: string) {
    return this.companies.listInvitationsForCompany(companyId);
  }

  @Post('active/invitations')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @RequirePermission('settings.invitations.create')
  async inviteToActiveCompany(
    @Body() dto: CreateCompanyInvitationDto,
    @CurrentUserId() userId: string,
    @CurrentCompanyId() companyId: string,
  ) {
    return this.companies.inviteToCompany(userId, companyId, dto);
  }

  @Post('active/invitations/:id/resend')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @RequirePermission('settings.invitations.resend')
  async resendActiveInvitation(
    @Param('id', new ParseUUIDPipe({ version: '4' })) invitationId: string,
    @CurrentCompanyId() companyId: string,
  ) {
    return this.companies.resendInvitation(companyId, invitationId);
  }

  @Post('active/invitations/:id/revoke')
  @HttpCode(200)
  @RequirePermission('settings.invitations.revoke')
  async revokeActiveInvitation(
    @Param('id', new ParseUUIDPipe({ version: '4' })) invitationId: string,
    @CurrentCompanyId() companyId: string,
  ) {
    return this.companies.revokeInvitation(companyId, invitationId);
  }

  @Post('invitations/accept')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async acceptInvitation(@Body() dto: AcceptCompanyInvitationDto, @CurrentUserId() userId: string) {
    return this.companies.acceptInvitation(userId, dto.token);
  }

  @Get('active/settings')
  @RequirePermission('settings.company.view')
  async getActiveSettings(@CurrentCompanyId() companyId: string) {
    return this.companies.getSettingsForCompany(companyId);
  }

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async create(@Body() dto: CreateCompanyDto, @CurrentUserId() userId: string) {
    return this.companies.createForUser(userId, dto);
  }

  @Patch('active')
  async switchActive(@Body() dto: SwitchCompanyDto, @CurrentUserId() userId: string) {
    return this.companies.switchActive(userId, dto.companyId);
  }

  @Patch('active/settings')
  @RequirePermission('settings.company.update')
  async updateActive(
    @Body() dto: UpdateCompanyDto,
    @CurrentUserId() userId: string,
    @CurrentCompanyId() companyId: string,
  ) {
    return this.companies.updateForCompanyUser(userId, companyId, dto);
  }
}
