import nodemailer from 'nodemailer';
import EmailLog from '../models/emailLogModel.js';

// HTML email template generator
function generateEmailTemplate({ subject, message, footer }) {
  return `
    <div style="font-family: Arial, sans-serif; background: #f9f9f9; padding: 32px;">
      <div style="max-width: 600px; margin: auto; background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); padding: 32px;">
        <h2 style="color: #2d3748;">${subject}</h2>
        <div style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 24px 0;">${message}</div>
        <div style="margin-top: 32px; color: #a0aec0; font-size: 13px;">${footer || 'This is an automated message from NextGen Kitchen.'}</div>
      </div>
    </div>
  `;
}

// SMTP config from env
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendEmail({ to, subject, message, meta, footer }) {
  let status = 'sent';
  let error = null;
  let info = null;
  try {
    const html = generateEmailTemplate({ subject, message, footer });
    info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `NextGen Kitchen <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error('EMAIL SEND ERROR:', err); // ← Add this!
    status = 'failed';
    error = err.message;
  }
  
  // Log every attempt
  await EmailLog.create({
    to,
    subject,
    message,
    status,
    sentAt: new Date(),
    error,
    meta,
  });
  if (status === 'failed') throw new Error(error);
  return info;
} 