import fs from 'fs/promises'
import { prisma } from '../../config/database.js'
import { saveLogo, deleteFile } from '../../services/storage.service.js'
import { ApiError } from '../../utils/ApiError.js'

export async function uploadLogo(attestationId, file, side, userId) {
  const att = await prisma.attestation.findUnique({ where: { id: attestationId } })
  if (!att) throw new ApiError(404, 'Attestation introuvable')

  const filename = `logo-${side}-${Date.now()}-${file.originalname}`
  const filepath = await saveLogo(filename, file.buffer, side)

  // Supprime les anciens logos du même côté
  await prisma.logo.deleteMany({
    where: { attestationId, side },
  })

  const logo = await prisma.logo.create({
    data: {
      filename,
      filepath,
      mimetype: file.mimetype,
      size: file.size,
      side,
      attestationId,
      uploadedById: userId,
    },
  })

  return logo
}

export async function listLogos(attestationId) {
  return prisma.logo.findMany({ where: { attestationId } })
}

export async function deleteLogo(id) {
  const logo = await prisma.logo.findUnique({ where: { id } })
  if (!logo) throw new ApiError(404, 'Logo introuvable')

  await deleteFile(logo.filepath)
  await prisma.logo.delete({ where: { id } })
  return true
}