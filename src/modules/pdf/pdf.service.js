import { generateAttestationPDF } from '../../services/pdf.service.js'
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

export async function generatePDF(attestationId) {
  const att = await prisma.attestation.findUnique({
    where: { id: attestationId },
    include: { student: true, template: true },
  })
  if (!att) throw new ApiError(404, 'Attestation introuvable')

  const { filepath } = await generateAttestationPDF(att, att.student, att.template)

  await prisma.attestation.update({
    where: { id: attestationId },
    data: { pdfPath: filepath },
  })

  return { filepath }
}