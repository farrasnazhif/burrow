import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import { render, type Email } from './emails';

@Injectable()
export class MailService {
  private readonly transport: Transporter;
  private readonly from: string;
  private readonly web: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    // shortcut: plain SMTP without auth (Mailpit); add SMTP_USER/SMTP_PASS + TLS for a real provider.
    // No SMTP_HOST (the tests): the JSON transport builds each message and sends nothing.
    this.transport = host
      ? createTransport({ host, port: Number(config.get('SMTP_PORT', 1025)) })
      : createTransport({ jsonTransport: true });
    this.from = config.getOrThrow<string>('MAIL_FROM');
    this.web = config.getOrThrow<string>('WEB_ORIGIN');
  }

  async send(email: Email): Promise<void> {
    await this.transport.sendMail({
      from: this.from,
      ...render(email, this.web),
    });
  }
}
