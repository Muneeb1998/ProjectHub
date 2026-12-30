import { createParamDecorator, ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { CompanyAuthorizedRequest } from '../authorization/company-authorization-context.js';

export function getAuthorizedCompanyId(request: Request & CompanyAuthorizedRequest): string {
  const companyId = request.companyAuthorization?.companyId;
  if (!companyId) throw new ForbiddenException('permission.denied');
  return companyId;
}

export const CurrentCompanyId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request & CompanyAuthorizedRequest>();
    return getAuthorizedCompanyId(request);
  },
);
