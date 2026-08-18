import nodemailer from 'nodemailer';

// Helper to configure transporter from environment
const getTransporter = () => {
  const isSecure = process.env.EMAIL_PORT === '465';
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: isSecure,
    auth: {
      user: process.env.EMAIL_USER || '',
      pass: process.env.EMAIL_PASS || '',
    },
  });
};

/**
 * Sends multi-channel alerts (Email SMTP)
 * @param {object} params - Alert arguments
 * @param {string} params.email - Recipient email address
 * @param {string} params.phone - Recipient phone number
 * @param {string} params.subject - Heading
 * @param {string} params.message - Body text
 */
export const sendNotification = async ({ email, phone, subject, message }) => {
  const isDev = (process.env.NODE_ENV || 'development') !== 'production';

  if (isDev) {
    console.log(`\n=== [DEV LOG] FARMORA NOTIFICATION ===`);
    console.log(`To Email : ${email}`);
    console.log(`Subject  : ${subject}`);
    console.log(`Message  : ${message}`);
    console.log(`======================================\n`);
  } else {
    console.log(`[PROD LOG] Dispatching email notification to ${email}`);
  }

  // 1. Dispatch Email via SMTP
  try {
    const transporter = getTransporter();
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@farmora.com',
      to: email,
      subject: `[Farmora] - ${subject}`,
      text: message,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
          <div style="background-color: #10B981; padding: 24px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 26px; font-weight: bold;">Farmora</h1>
            <p style="margin: 6px 0 0 0; font-size: 14px; opacity: 0.9;">Smart Agriculture Marketplace</p>
          </div>
          <div style="padding: 24px; color: #334155; line-height: 1.6; background-color: #ffffff;">
            <h2 style="color: #0f172a; margin-top: 0; font-size: 18px;">${subject}</h2>
            <p style="font-size: 15px; color: #334155;">${message}</p>
            <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
            <p style="font-size: 12px; color: #94a3b8; text-align: center;">This is an automated message from Farmora. Please do not reply directly to this email.</p>
          </div>
        </div>
      `,
    };

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await transporter.sendMail(mailOptions);
      if (isDev) console.log('✔ Email sent via SMTP successfully');
    } else {
      if (isDev) console.log('ℹ EMAIL_USER/EMAIL_PASS not configured in .env; SMTP dispatch skipped, logged above for dev testing.');
    }
  } catch (error) {
    console.error('✘ Email dispatch failed:', error.message);
  }
};

