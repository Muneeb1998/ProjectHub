import { createParamDecorator, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export function getSessionUserId(request: Request): string {
  const userId = request.session.userId;
  if (!userId) throw new UnauthorizedException('auth.sessionExpired');
  return userId;
}

export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    return getSessionUserId(request);
  },
);
