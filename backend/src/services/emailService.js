const BrevoSdk = require('@getbrevo/brevo');
const nodemailer = require('nodemailer');

// ═══════════════════════════════════════════
// BREVO SDK VERSION COMPATIBILITY SHIM
// ═══════════════════════════════════════════
class CompatibilityTransactionalEmailsApi {
  constructor() {
    this.apiKey = '';
    this.client = null;
  }
  setApiKey(keyType, value) {
    this.apiKey = value;
    if (value) {
      this.client = new BrevoSdk.BrevoClient({ apiKey: value });
    }
  }
  async sendTransacEmail(sendSmtpEmail) {
    if (!this.client) {
      throw new Error("Brevo Client is not configured. Add BREVO_API_KEY to your .env file.");
    }
    return await this.client.transactionalEmails.sendTransacEmail(sendSmtpEmail);
  }
}

// Emulate Brevo SDK classes matching the user's snippet interfaces
const Brevo = {
  TransactionalEmailsApi: CompatibilityTransactionalEmailsApi,
  TransactionalEmailsApiApiKeys: {
    apiKey: 'apiKey'
  },
  SendSmtpEmail: function() {
    return {};
  }
};

// ═══════════════════════════════════════════
// USER'S INITIATION CODES (ADAPTED TO COMMONJS)
// ═══════════════════════════════════════════
const apiInstance = new Brevo.TransactionalEmailsApi();
if (process.env.BREVO_API_KEY) {
  apiInstance.setApiKey(
    Brevo.TransactionalEmailsApiApiKeys.apiKey,
    process.env.BREVO_API_KEY
  );
}

function generateOTP() {
  return Math.floor(
    100000 + Math.random() * 900000
  ).toString();
}

// ═══════════════════════════════════════════
// EMAIL DELIVERY SERVICES
// ═══════════════════════════════════════════
async function sendVerificationEmail(email, name, code) {
  let emailSent = false;
  let method = 'Console Log';

  // 1. Brevo API Method
  if (process.env.BREVO_API_KEY) {
    try {
      // Create send payload in format matching Brevo transactional API
      const sendSmtpEmail = {
        subject: "Confirm your email for ProTask",
        htmlContent: `
          <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: auto; border: 1px solid #e5e7eb; border-radius: 12px; background: #fff;">
            <h2 style="color: #4f46e5; border-bottom: 2px solid #f3f4f6; padding-bottom: 10px;">Welcome to ProTask, ${name || 'User'}!</h2>
            <p style="font-size: 14px; line-height: 1.5;">Thank you for registering. Please confirm your email coordinates to set up your productivity class routine.</p>
            <div style="text-align: center; margin: 25px 0;">
              <p style="font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin: 0 0 5px 0;">Verification Code</p>
              <div style="font-size: 32px; font-weight: 800; letter-spacing: 6px; padding: 12px 24px; background: #f3f4f6; display: inline-block; border-radius: 8px; color: #1f2937; border: 1px solid #e5e7eb;">
                ${code}
              </div>
            </div>
            <p style="font-size: 12px; color: #9ca3af; border-top: 1px solid #f3f4f6; padding-top: 15px; margin-top: 20px;">If you did not request this code, please ignore this email.</p>
          </div>
        `,
        sender: { 
          name: process.env.BREVO_SENDER_NAME || "ProTask Team", 
          email: process.env.BREVO_SENDER_EMAIL || "no-reply@protask.com" 
        },
        to: [{ email: email }]
      };

      await apiInstance.sendTransacEmail(sendSmtpEmail);
      emailSent = true;
      method = 'Brevo API';
    } catch (err) {
      console.error('Brevo API send error:', err.message || err);
    }
  }

  // 2. SMTP Nodemailer Fallback
  if (!emailSent && process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_EMAIL,
          pass: process.env.SMTP_PASSWORD
        }
      });

      await transporter.sendMail({
        from: `"ProTask Verification" <${process.env.SMTP_EMAIL}>`,
        to: email,
        subject: "ProTask Registration Code",
        text: `Hello ${name || 'User'},\n\nConfirm your registration using verification code: ${code}\n\nBest,\nProTask Team`,
        html: `<p>Hello ${name || 'User'},</p><p>Confirm your registration using verification code:</p><h2>${code}</h2>`
      });
      emailSent = true;
      method = 'Nodemailer SMTP';
    } catch (err) {
      console.error('Nodemailer SMTP send error:', err.message || err);
    }
  }

  // 3. Local Console Fallback
  if (!emailSent) {
    console.log(`\n==========================================\n[EMAIL CONFIRMATION SANDBOX PREVIEW]\nTo: ${name} <${email}>\nVerification Code: ${code}\n==========================================\n`);
  }

  return {
    success: true,
    method,
    localPreviewCode: emailSent ? null : code
  };
}

// Export both default apiInstance and helper functions in CommonJS format
module.exports = apiInstance;
module.exports.generateOTP = generateOTP;
module.exports.sendVerificationEmail = sendVerificationEmail;
