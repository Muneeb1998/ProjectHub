import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getStatus(): { application: string; status: string } {
    return { application: 'Project Management API', status: 'ok' };
  }
}
