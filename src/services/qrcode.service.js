// backend/src/services/qrcode.service.js
import QRCode from 'qrcode'
import { env } from '../config/env.js'

export async function generateQRCodeDataURL(attestationNumber) {
  // Sécurise: strip trailing slashes pour éviter // dans l'URL
  const base = (env.publicVerifyUrl || '').replace(/\/+$/, '')

  if (!base) {
    throw new Error(
      'PUBLIC_VERIFY_URL non configuré. Ex: https://ton-domaine.com/verify'
    )
  }

  const verifyUrl = `${base}/${encodeURIComponent(attestationNumber)}`
  
  // 🚨 NY DEBUG LOG IZAY (HO HITANAO AO AMIN'NY RENDER LOGS)
  console.log("==========================================")
  console.log("🔍 DEBUG QR CODE - ATTESTATION:", attestationNumber)
  console.log("Valeur process.env.PUBLIC_VERIFY_URL :", process.env.PUBLIC_VERIFY_URL)
  console.log("Valeur env.publicVerifyUrl           :", env.publicVerifyUrl)
  console.log("URL FINALE DANS LE QR                :", verifyUrl)
  console.log("==========================================")

  const dataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 300,
    color: { dark: '#0f2c5c', light: '#ffffff' },
    errorCorrectionLevel: 'H',
  })

  return { verifyUrl, dataUrl }
}

export default { generateQRCodeDataURL }