import type { NextFunction, Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';

export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const origin = req.get('origin');
  const allowedOrigin = new URL(process.env.FRONTEND_URL || 'http://localhost:5173').origin;
  const supplied = req.get('x-csrf-token');
  const expected = req.session.csrfToken;
  if (
    (origin && origin !== allowedOrigin) ||
    !supplied ||
    !expected ||
    !/^[a-f0-9]{64}$/.test(supplied) ||
    supplied.length !== expected.length ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
  ) {
    res.status(403).json({ statusCode: 403, message: 'auth.csrf' });
    return;
  }
  next();
}
