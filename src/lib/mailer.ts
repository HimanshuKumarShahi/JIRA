import nodemailer from "nodemailer";

interface SendVerificationKeyParams {
  to: string;
  otp: string;
  type: "email-verification" | "sign-in" | "forget-password" | "change-email";
  expiresMinutes?: number;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || "2525");
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || "JiraFlow <no-reply@jiraflow.app>";

  if (!host || !user || !pass) {
    return null;
  }

  return { host, port, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export async function sendVerificationKeyEmail({
  to,
  otp,
  type,
  expiresMinutes = 10,
}: SendVerificationKeyParams): Promise<void> {
  const config = getSmtpConfig();

  const subjectMap: Record<SendVerificationKeyParams["type"], string> = {
    "email-verification": `Your JiraFlow verification key: ${otp}`,
    "sign-in": `Your JiraFlow sign-in key: ${otp}`,
    "forget-password": `Reset your JiraFlow password: ${otp}`,
    "change-email": `Confirm your new email address: ${otp}`,
  };

  const titleMap: Record<SendVerificationKeyParams["type"], string> = {
    "email-verification": "Verify your email address",
    "sign-in": "Sign in to JiraFlow",
    "forget-password": "Reset your password",
    "change-email": "Confirm email change",
  };

  const subject = subjectMap[type];
  const title = titleMap[type];

  if (!config) {
    console.info(
      `\n[JiraFlow Mailer - SMTP not configured]\nTo: ${to}\nType: ${type}\nVerification Key: ${otp} (valid for ${expiresMinutes} min)\n`
    );
    return;
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  const text = [
    `${title}`,
    "",
    `Use this verification key to continue: ${otp}`,
    "",
    `This key expires in ${expiresMinutes} minutes. If you did not request this, you can safely ignore this message.`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px;">
      <div style="font-size: 13px; font-weight: 600; color: #2563eb; margin-bottom: 12px;">JiraFlow</div>
      <h1 style="font-size: 20px; font-weight: 600; margin: 0 0 8px;">${title}</h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.5; margin: 0 0 24px;">
        Enter the 6-digit verification key below to activate your account. It expires in ${expiresMinutes} minutes.
      </p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 24px;">
        <span style="font-family: 'Courier New', monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #0f172a;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #64748b; margin: 0;">
        If you did not request this key, you can ignore this email.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: config.from,
    to,
    subject,
    text,
    html,
  });
}
