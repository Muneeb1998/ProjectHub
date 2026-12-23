import { Store, type SessionData } from 'express-session';
import type { PrismaService } from '../prisma/prisma.service.js';

type Done = (error?: unknown) => void;

/** Server-side sessions remain valid across application restarts. */
export class PrismaSessionStore extends Store {
  private lastCleanup = 0;
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  override get(id: string, callback: (error: unknown, session?: SessionData | null) => void): void {
    this.prisma.session
      .findUnique({ where: { id } })
      .then(async (row) => {
        if (!row) return callback(null, null);
        if (row.expiresAt <= new Date()) {
          await this.prisma.session.deleteMany({ where: { id } });
          return callback(null, null);
        }
        callback(null, JSON.parse(row.data) as SessionData);
      })
      .catch(callback);
  }

  override set(id: string, session: SessionData, callback: Done = () => {}): void {
    // Bound expired-session storage during normal traffic without a second timer.
    if (Date.now() - this.lastCleanup > 60 * 60 * 1000) {
      this.lastCleanup = Date.now();
      void this.prisma.session
        .deleteMany({ where: { expiresAt: { lt: new Date() } } })
        .catch(() => {
          this.lastCleanup = 0;
        });
    }
    const expiresAt = session.cookie.expires
      ? new Date(session.cookie.expires)
      : new Date(Date.now() + 8 * 60 * 60 * 1000);
    const data = JSON.stringify(session);
    this.prisma.session
      .upsert({ where: { id }, create: { id, data, expiresAt }, update: { data, expiresAt } })
      .then(() => callback())
      .catch(callback);
  }

  override destroy(id: string, callback: Done = () => {}): void {
    this.prisma.session
      .deleteMany({ where: { id } })
      .then(() => callback())
      .catch(callback);
  }
}
