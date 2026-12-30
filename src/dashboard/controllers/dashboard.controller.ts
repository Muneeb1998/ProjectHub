import { Controller, Get } from '@nestjs/common';
import { CurrentUserId } from '../../decorators/current-user-id.decorator.js';
import { DashboardService } from '../services/dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  async getDashboard(@CurrentUserId() userId: string) {
    return this.dashboard.getDashboard(userId);
  }
}
