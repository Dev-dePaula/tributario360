import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { requiredEnv } from '../common/required-env';

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly from: string;

  constructor() {
    const hasSmtpConfig = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

    if (hasSmtpConfig) {
      this.from = requiredEnv('SMTP_FROM');
      this.transporter = nodemailer.createTransport({
        host: requiredEnv('SMTP_HOST'),
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: requiredEnv('SMTP_USER'),
          pass: requiredEnv('SMTP_PASS'),
        },
      });
      return;
    }

    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP_HOST, SMTP_USER, SMTP_PASS e SMTP_FROM não configurados.');
    }

    this.from = process.env.SMTP_FROM || 'dev@tributario360.local';
    this.transporter = null;
    this.logger.warn('SMTP não configurado — e-mails serão apenas registrados no console (modo desenvolvimento).');
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[e-mail simulado] Para: ${message.to} | Assunto: ${message.subject}\n${message.text}`);
      return;
    }

    await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
  }
}
