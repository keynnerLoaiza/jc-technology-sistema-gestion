// utils/mailer.js
let nodemailer;

function loadNodemailer() {
  if (!nodemailer) {
    nodemailer = require('nodemailer');
  }
  return nodemailer;
}

let transporter = null;

function createTransporter() {
  try {
    const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
    const isSecure = port === 465;
    
    const mailer = loadNodemailer();
    return mailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: port,
      secure: isSecure, // true for 465, false for other ports
      requireTLS: true, // Force TLS
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2',
        ciphers: 'HIGH:!aNULL:!MD5:!RC4'
      },
      connectionTimeout: 10000,
      greetingTimeout: 5000,
      socketTimeout: 10000
    });
  } catch (error) {
    console.error('Error creating SMTP transporter:', {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    return null;
  }
}

async function sendMail({ to, subject, html, text }) {
  try {
    // Validar parámetros requeridos
    if (!to || !subject) {
      return { success: false, error: 'Destinatario y asunto son requeridos' };
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn('SMTP no configurado. Revisa variables de entorno (SMTP_USER / SMTP_PASS). Correo no enviado.');
      return { success: false, error: 'SMTP no configurado' };
    }

    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
      text
    };

    if (!transporter) {
      transporter = createTransporter();
    }

    if (!transporter) {
      return { success: false, error: 'Transporter no disponible' };
    }

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', {
      messageId: info.messageId,
      to: to,
      subject: subject,
      timestamp: new Date().toISOString()
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email sending failed:', {
      message: error.message,
      code: error.code,
      to: to,
      subject: subject,
      timestamp: new Date().toISOString()
    });
    return { success: false, error: error.message };
  }
}

module.exports = { sendMail };
