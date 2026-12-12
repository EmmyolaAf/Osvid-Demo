import nodemailer from "nodemailer";

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  bcc?: string | string[];
  replyTo?: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

export function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!host || !user || !pass) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT?.trim() || "465");
  const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure =
    secureEnv === "true" ? true : secureEnv === "false" ? false : port === 465;

  const fromEmail = process.env.FROM_EMAIL?.trim() || user;
  const fromName = process.env.FROM_NAME?.trim() || "OSVID LTD";

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 465,
    secure,
    user,
    pass,
    fromEmail,
    fromName,
  };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export async function sendMail(options: SendMailOptions): Promise<{ messageId: string }> {
  const config = getSmtpConfig();
  if (!config) {
    throw new Error(
      "Inbuilt SMTP email service is not configured yet. Add SMTP_HOST, SMTP_USER, and SMTP_PASS on the server."
    );
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  const info = await transporter.sendMail({
    from: `${config.fromName} <${config.fromEmail}>`,
    to: options.to,
    bcc: options.bcc,
    replyTo: options.replyTo || config.fromEmail,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });

  return {
    messageId: info.messageId || `smtp_${Date.now()}`,
  };
}
