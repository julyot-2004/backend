import nodemailer from 'nodemailer'
import logger from '../config/logger.js'

let transporter = null

function getTransporter() {
  if (transporter) return transporter

  if (!process.env.SMTP_HOST) {
    return null
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  return transporter
}

export async function sendMail({ to, subject, html, text }) {
  const t = getTransporter()
  if (!t) {
    logger.warn('SMTP non configuré, email non envoyé')
    return null
  }

  try {
    const info = await t.sendMail({
      from: process.env.SMTP_FROM || 'noreply@attestation.mg',
      to,
      subject,
      html,
      text,
    })
    return info
  } catch (err) {
    logger.error('Mail error:', err.message)
    return null
  }
}

export async function sendAttestationNotification({ to, attestationNumber, studentName }) {
  return sendMail({
    to,
    subject: `Attestation ${attestationNumber} disponible`,
    html: `
      <h2>Attestation disponible</h2>
      <p>Bonjour,</p>
      <p>Une nouvelle attestation a été générée pour <strong>${studentName}</strong>.</p>
      <p>Numéro : <strong>${attestationNumber}</strong></p>
    `,
  })
}