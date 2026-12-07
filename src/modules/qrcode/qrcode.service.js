import { generateQRCodeDataURL } from '../../services/qrcode.service.js'
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

export async function generateQR(attestationId) {
  const att = await prisma.attestation.findUnique({ where: { id: attestationId } })
  if (!att) throw new ApiError(404, 'Attestation introuvable')

  const { verifyUrl, dataUrl } = await generateQRCodeDataURL(att.attestationNumber)

  await prisma.attestation.update({
    where: { id: attestationId },
    data: { qrCodeData: dataUrl },
  })

  return { verifyUrl, dataUrl }
}