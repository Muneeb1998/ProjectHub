import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { renderAccountEmail } from './mail.template.js';

@Injectable()
export class MailService {
  private readonly transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'mailpit',
    port: Number(process.env.SMTP_PORT || 1025),
    secure: process.env.SMTP_SECURE === 'true',
    ...(process.env.SMTP_USER
      ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } }
      : {}),
    connectionTimeout: 5000,
    socketTimeout: 10000,
  });

  async sendLink(
    email: string,
    token: string,
    kind: 'verify' | 'reset' | 'invite',
    language: string,
  ): Promise<void> {
    const link = new URL(
      kind === 'verify'
        ? `/verify-email/${token}`
        : kind === 'reset'
          ? '/reset-password'
          : `/accept-invitation/${token}`,
      process.env.FRONTEND_URL || 'http://localhost:5173',
    );
    if (kind === 'reset') link.searchParams.set('token', token);
    const content = renderAccountEmail(kind, language, link.toString());
    try {
      await this.transport.sendMail({
        from: process.env.MAIL_FROM || 'ProjectHub <hello@projecthub.local>',
        to: email,
        ...content,
      });
    } catch {
      throw new ServiceUnavailableException('auth.mailUnavailable');
    }
  }
}
