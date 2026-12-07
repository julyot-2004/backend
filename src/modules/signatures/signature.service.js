import { prisma } from '../../config/database.js'
import { signData, verifySignature } from '../../services/crypto.service.js'
import { ApiError } from '../../utils/ApiError.js'

export async function signAttestation(attestationId, userId) {
  const att = await prisma.attestation.findUnique({
    where: { id: attestationId },
    include: { student: true },
  })
  if (!att) throw new ApiError(404, 'Attestation introuvable')

  const dataToSign = {
    attestationNumber: att.attestationNumber,
    verificationCode: att.verificationCode,
    studentId: att.studentId,
    studentMatricule: att.student.matricule,
    academicYear: att.academicYear,
    formation: att.formation,
    level: att.level,
    diploma: att.diploma,
    establishment: att.establishment,
    issueDate: att.issueDate?.toISOString(),
  }

  const { hash, signature, algorithm, publicKeyId } = signData(dataToSign)

  const sig = await prisma.signature.upsert({
    where: { attestationId },
    update: { hash, signature, algorithm, publicKeyId, signedById: userId, signedAt: new Date(), isValid: true },
    create: {
      attestationId,
      versionNumber: att.currentVersion,
      hash,
      signature,
      algorithm,
      publicKeyId,
      signedById: userId,
      isValid: true,
    },
  })

  await prisma.attestation.update({
    where: { id: attestationId },
    data: { status: 'SIGNED', signedAt: new Date(), currentHash: hash },
  })

  return sig
}

export async function getSignature(attestationId) {
  return prisma.signature.findUnique({ where: { attestationId } })
}

export async function verifyAttestationSignature(attestationId) {
  const sig = await prisma.signature.findUnique({ where: { attestationId } })
  if (!sig) return { valid: false, reason: 'Aucune signature' }

  const att = await prisma.attestation.findUnique({
    where: { id: attestationId },
    include: { student: true },
  })

  const dataToSign = {
    attestationNumber: att.attestationNumber,
    verificationCode: att.verificationCode,
    studentId: att.studentId,
    studentMatricule: att.student.matricule,
    academicYear: att.academicYear,
    formation: att.formation,
    level: att.level,
    diploma: att.diploma,
    establishment: att.establishment,
    issueDate: att.issueDate?.toISOString(),
  }

  return verifySignature(dataToSign, sig.signature)
}