// backend/src/services/qrcode.service.js
import QRCode from 'qrcode'
import { env } from '../config/env.js'

/**
 * Génère un QR code qui pointe vers l'URL HTTPS de vérification.
 *
 * Exemple:
 *   env.publicVerifyUrl = "https://ton-frontend.com/verify"
 *   attestationNumber   = "ATT-2026-000123"
 *   → verifyUrl = "https://ton-frontend.com/verify/ATT-2026-000123"
 */
export async function generateQRCodeDataURL(attestationNumber) {
  // Sécurise: strip trailing slashes pour éviter // dans l'URL
  const base = (env.publicVerifyUrl || '').replace(/\/+$/, '')

  if (!base) {
    throw new Error(
      'PUBLIC_VERIFY_URL non configuré. Ex: https://ton-domaine.com/verify'
    )
  }

  const verifyUrl = `${base}/${encodeURIComponent(attestationNumber)}`

  console.log(`[CODE QR] Génération du QR pour: ${attestationNumber}`)
  console.loglog(`[QR CODE] URL d'utilisation: ${verifyUrl}`)
  const dataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 300,
    color: { dark: '#0f2c5c', light: '#ffffff' },
    errorCorrectionLevel: 'H',
  })

  return { verifyUrl, dataUrl }
}

export default { generateQRCodeDataURL }