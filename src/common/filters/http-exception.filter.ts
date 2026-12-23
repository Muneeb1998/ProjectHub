import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

/** Never log request bodies, cookies, tokens, or Prisma's query/value dumps. */
export function errorDiagnostic(exception: unknown) {
  const error = exception instanceof Error ? exception : new Error('Unknown thrown value');
  const code =
    exception &&
    typeof exception === 'object' &&
    'code' in exception &&
    typeof exception.code === 'string' &&
    /^P\d{4}$/.test(exception.code)
      ? exception.code
      : undefined;
  const field =
    error.name === 'PrismaClientValidationError'
      ? /Unknown field `([A-Za-z][A-Za-z0-9_]*)`/.exec(error.message)?.[1]
      : undefined;
  return {
    type: error.name,
    ...(code ? { code } : {}),
    ...(field
      ? {
          diagnostic: `Unknown Prisma field: ${field}. Check schema, migrations, and generated client.`,
        }
      : {}),
    // Stack frames locate application code without including exception payloads.
    frames: error.stack
      ?.split('\n')
      .filter((line) => /^\s*at /.test(line))
      .slice(0, 8),
  };
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const requestId = response.locals.requestId as string | undefined;
    if (exception instanceof HttpException && exception.getStatus() < 500) {
      const payload = exception.getResponse();
      response.status(exception.getStatus()).json({
        statusCode: exception.getStatus(),
        ...(typeof payload === 'string' ? { message: payload } : payload),
        requestId,
      });
      return;
    }

    this.logger.error(
      JSON.stringify({
        requestId,
        method: request.method,
        route: typeof request.route?.path === 'string' ? request.route.path : 'unmatched',
        ...errorDiagnostic(exception),
      }),
    );
    // Preserve intentionally raised service-unavailable messages; redact unexpected failures.
    const statusCode = exception instanceof HttpException ? exception.getStatus() : 500;
    const payload = exception instanceof HttpException ? exception.getResponse() : null;
    const message =
      payload &&
      typeof payload === 'object' &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : 'errors.internal';
    response.status(statusCode).json({ statusCode, message, requestId });
  }
}
