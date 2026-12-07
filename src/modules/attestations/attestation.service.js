// backend/src/modules/attestations/attestation.service.js
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'
import { signData } from '../../services/crypto.service.js'
import { generateQRCodeDataURL } from '../../services/qrcode.service.js'
import {
  generateAttestationNumber,
  generateVerificationCode,
} from '../../utils/identifiers.js'
import { createVersion } from './attestation.versioning.js'
import {
  notifyAdmins,
  createNotification,
} from '../notifications/notification.service.js'
import { NOTIFICATION_TYPE } from '../../config/constants.js'
import { canTransition, getStatusLabel } from './attestation.lifecycle.js'
import { logAction } from '../../services/auditLogger.js'



function assertTransition(currentStatus, targetStatus) {
  if (!canTransition(currentStatus, targetStatus)) {
    throw new ApiError(
      400,
      `Transition invalide : ${getStatusLabel(currentStatus)} → ${getStatusLabel(targetStatus)}`
    )
  }
}



export async function listAttestations({
  search,
  status,
  academicYear,
  level,
  parcours,
  page = 1,
  limit = 50,
}) {
  const where = {}
  if (status) where.status = status
  if (academicYear) where.academicYear = academicYear
  if (level) where.level = level
  if (parcours) where.parcours = parcours

  if (search) {
    where.OR = [
      { attestationNumber: { contains: search } },
      { verificationCode: { contains: search } },
      { student: { firstName: { contains: search } } },
      { student: { lastName: { contains: search } } },
      { student: { matricule: { contains: search } } },
    ]
  }

  const pageNum = parseInt(page) || 1
  const limitNum = parseInt(limit) || 50

  const [attestations, total] = await Promise.all([
    prisma.attestation.findMany({
      where,
      include: { student: true, template: true, signature: true },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.attestation.count({ where }),
  ])

  return {
    data: attestations,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  }
}


export async function getAttestation(id) {
  const att = await prisma.attestation.findUnique({
    where: { id },
    include: {
      student: true,
      template: true,
      signature: true,
      versions: { orderBy: { versionNumber: 'desc' } },
      createdBy: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
      revokedBy: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    },
  })
  if (!att) throw new ApiError(404, 'Attestation introuvable')
  return att
}


export async function createAttestation(data, userId) {
  const student = await prisma.student.findUnique({
    where: { id: data.studentId },
  })
  if (!student) throw new ApiError(404, 'Étudiant introuvable')

  const template = data.templateId
    ? await prisma.template.findUnique({ where: { id: data.templateId } })
    : await prisma.template.findFirst({ where: { isDefault: true } })

  const attestationNumber = generateAttestationNumber()
  const verificationCode = generateVerificationCode()

  const attestation = await prisma.attestation.create({
    data: {
      attestationNumber,
      verificationCode,
      studentId: student.id,
      createdById: userId,
      templateId: template?.id,
      academicYear: data.academicYear,
      formation: data.formation || student.formation || 'Informatique',
      level: data.level || student.level,
      diploma: data.diploma,
      domaine: data.domaine,
      mention: data.mention,
      mention1: data.mention1,
      parcours: data.parcours || student.parcours,
      establishment: data.establishment || "Université d'Antananarivo",
      directorName: data.directorName,
      presidentName: data.presidentName,
      issueDate: data.issueDate ? new Date(data.issueDate) : null,
      status: 'DRAFT',
      currentVersion: 1,
    },
  })

  await createVersion(attestation.id, attestation, userId)


  await logAction({
    userId,
    attestationId: attestation.id,
    action: 'CREATE_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: attestation.id,
    description: `Attestation ${attestationNumber} créée (brouillon)`,
    metadata: { studentId: student.id },
  })

  await notifyAdmins({
    type: NOTIFICATION_TYPE.ATTESTATION_CREATED,
    title: 'Nouvelle attestation créée',
    message: `Attestation ${attestationNumber} pour ${student.firstName} ${student.lastName} créée en brouillon.`,
    link: `/admin/attestations/${attestation.id}`,
  })

  return getAttestation(attestation.id)
}



export async function updateAttestation(id, data, userId) {
  const attestation = await prisma.attestation.findUnique({ where: { id } })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')

  if (['SIGNED', 'DELIVERED', 'ACTIVE', 'REVOKED'].includes(attestation.status)) {
    throw new ApiError(
      400,
      'Impossible de modifier une attestation signée/active/révoquée'
    )
  }

  const updated = await prisma.attestation.update({
    where: { id },
    data: {
      academicYear: data.academicYear,
      formation: data.formation,
      level: data.level,
      diploma: data.diploma,
      domaine: data.domaine,
      mention: data.mention,
      mention1: data.mention1,
      parcours: data.parcours,
      establishment: data.establishment,
      directorName: data.directorName,
      presidentName: data.presidentName,
      issueDate: data.issueDate ? new Date(data.issueDate) : null,
      currentVersion: { increment: 1 },
    },
  })

  await createVersion(id, updated, userId)

  await logAction({
    userId,
    attestationId: id,
    action: 'UPDATE_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} modifiée`,
  })

  return getAttestation(id)
}



export async function validateAttestation(id, userId) {
  const attestation = await prisma.attestation.findUnique({
    where: { id },
    include: { student: true },
  })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')

  assertTransition(attestation.status, 'VALIDATED')

  await prisma.attestation.update({
    where: { id },
    data: { status: 'VALIDATED' },
  })

  await logAction({
    userId,
    attestationId: id,
    action: 'VALIDATE_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} validée`,
  })

  await notifyAdmins({
    type: NOTIFICATION_TYPE.ATTESTATION_VALIDATED,
    title: 'Attestation validée',
    message: `${attestation.attestationNumber} (${attestation.student.firstName} ${attestation.student.lastName}) a été validée.`,
    link: `/admin/attestations/${id}`,
  })

  return getAttestation(id)
}


export async function signAttestation(id, userId) {
  const attestation = await prisma.attestation.findUnique({
    where: { id },
    include: { student: true },
  })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')

  
  assertTransition(attestation.status, 'SIGNED')


  const { hash, signature, algorithm, publicKeyId } = signData(attestation)


  const { dataUrl: qrDataUrl } = await generateQRCodeDataURL(
    attestation.attestationNumber
  )

  await prisma.signature.upsert({
    where: { attestationId: id },
    update: {
      hash,
      signature,
      algorithm,
      publicKeyId,
      versionNumber: attestation.currentVersion,
      signedById: userId,
      signedAt: new Date(),
      isValid: true,
    },
    create: {
      attestationId: id,
      hash,
      signature,
      algorithm,
      publicKeyId,
      versionNumber: attestation.currentVersion,
      signedById: userId,
      isValid: true,
    },
  })

  await prisma.attestation.update({
    where: { id },
    data: {
      status: 'SIGNED',
      signedAt: new Date(),
      currentHash: hash,
      qrCodeData: qrDataUrl,
    },
  })

  await logAction({
    userId,
    attestationId: id,
    action: 'SIGN_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} signée (Ed25519)`,
    metadata: { hash, algorithm },
  })

  await notifyAdmins({
    type: NOTIFICATION_TYPE.ATTESTATION_SIGNED,
    title: 'Attestation signée',
    message: `Signature Ed25519 appliquée sur ${attestation.attestationNumber}. Prête à être délivrée.`,
    link: `/admin/attestations/${id}`,
  })

  return getAttestation(id)
}



export async function deliverAttestation(id, userId) {
  const attestation = await prisma.attestation.findUnique({
    where: { id },
    include: { student: true },
  })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')

 
  assertTransition(attestation.status, 'DELIVERED')

  await prisma.attestation.update({
    where: { id },
    data: { status: 'DELIVERED', deliveredAt: new Date() },
  })

  await logAction({
    userId,
    attestationId: id,
    action: 'DELIVER_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} délivrée`,
  })

  await notifyAdmins({
    type: NOTIFICATION_TYPE.ATTESTATION_DELIVERED,
    title: 'Attestation délivrée',
    message: `${attestation.attestationNumber} délivrée à ${attestation.student.firstName} ${attestation.student.lastName}.`,
    link: `/admin/attestations/${id}`,
  })

  return getAttestation(id)
}


export async function activateAttestation(id, userId) {
  const attestation = await prisma.attestation.findUnique({
    where: { id },
    include: { student: true },
  })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')

 
  assertTransition(attestation.status, 'ACTIVE')

  await prisma.attestation.update({
    where: { id },
    data: { status: 'ACTIVE' },
  })

  await logAction({
    userId,
    attestationId: id,
    action: 'DELIVER_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} activée`,
  })

  await notifyAdmins({
    type: NOTIFICATION_TYPE.ATTESTATION_DELIVERED,
    title: 'Attestation activée ',
    message: `${attestation.attestationNumber} est maintenant active et vérifiable publiquement.`,
    link: `/admin/attestations/${id}`,
  })

  return getAttestation(id)
}

export async function archiveAttestation(id, userId) {
  const attestation = await prisma.attestation.findUnique({ where: { id } })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')


  assertTransition(attestation.status, 'ARCHIVED')

  await prisma.attestation.update({
    where: { id },
    data: { status: 'ARCHIVED' },
  })

  await logAction({
    userId,
    attestationId: id,
    action: 'ARCHIVE_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} archivée`,
  })

  return getAttestation(id)
}



export async function revokeAttestation(id, userId, reason) {
  const attestation = await prisma.attestation.findUnique({
    where: { id },
    include: { student: true },
  })
  if (!attestation) throw new ApiError(404, 'Attestation introuvable')


  assertTransition(attestation.status, 'REVOKED')

  await prisma.attestation.update({
    where: { id },
    data: {
      status: 'REVOKED',
      revokedAt: new Date(),
      revokedById: userId,
      revocationReason: reason,
    },
  })

  await logAction({
    userId,
    attestationId: id,
    action: 'REVOKE_ATTESTATION',
    entityType: 'ATTESTATION',
    entityId: id,
    description: `Attestation ${attestation.attestationNumber} révoquée : ${reason}`,
    metadata: { reason },
  })

  await notifyAdmins({
    type: NOTIFICATION_TYPE.ATTESTATION_REVOKED,
    title: 'Attestation révoquée',
    message: `${attestation.attestationNumber} révoquée. Motif : ${reason}`,
    link: `/admin/attestations/${id}`,
  })

  return getAttestation(id)
}