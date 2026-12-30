import { Controller, Get, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { DashboardService } from '../../services/dashboard/dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  async getDashboard(@Req() req: Request) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException('auth.sessionExpired');
    return this.dashboard.getDashboard(userId);
  }
}
