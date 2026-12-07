import { prisma } from '../../config/database.js'
import { verifySignature } from '../../services/crypto.service.js'

// ═══════════════════════════════════════════════════════════════
// MAIN VERIFY
// ═══════════════════════════════════════════════════════════════

export async function verifyAttestation({
  attestationNumber,
  verificationCode,
  method,
  ipAddress,
  userAgent,
}) {
  let attestation = null

  // ─── 1. Recherche par numéro OU code ───
  if (attestationNumber) {
    attestation = await prisma.attestation.findUnique({
      where: { attestationNumber },
      include: { student: true, signature: true },   // ← IMPORTANT: student
    })
  } else if (verificationCode) {
    attestation = await prisma.attestation.findUnique({
      where: { verificationCode },
      include: { student: true, signature: true },
    })
  }

  // ─── 2. Log data ───
  const logData = {
    attestationId: attestation?.id || null,
    method: method || 'ATTESTATION_NUMBER',
    verificationCode: verificationCode || attestationNumber || null,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
  }

  // ═══════════════════════════════════════════════════════════════
  // CAS 1 : Introuvable
  // ═══════════════════════════════════════════════════════════════
  if (!attestation) {
    await prisma.verificationLog.create({
      data: {
        ...logData,
        status: 'FAILED',
        failureReason: 'Attestation introuvable',
      },
    })

    return {
      status: 'INVALID',
      title: 'Attestation introuvable',
      message:
        "Aucune attestation ne correspond à ce numéro ou code. Vérifiez les informations saisies.",
      details: null,
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CAS 2 : Révoquée
  // ═══════════════════════════════════════════════════════════════
  if (attestation.status === 'REVOKED') {
    await prisma.verificationLog.create({
      data: {
        ...logData,
        status: 'REVOKED',
        signatureValid: true,
        integrityValid: true,
        statusValid: false,
        failureReason: 'Attestation révoquée',
      },
    })

    return {
      status: 'REVOKED',
      title: 'Attestation révoquée',
      message: `Le document a été émis par l'établissement, mais son statut actuel est révoqué.${
        attestation.revocationReason
          ? ` Motif : ${attestation.revocationReason}`
          : ''
      }`,
      details: buildDetails(attestation),
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CAS 3 : Pas encore active (DRAFT, VALIDATED, SIGNED, DELIVERED)
  // ═══════════════════════════════════════════════════════════════
  if (attestation.status !== 'ACTIVE' && attestation.status !== 'ARCHIVED') {
    await prisma.verificationLog.create({
      data: {
        ...logData,
        status: 'INVALID',
        signatureValid: !!attestation.signature,
        integrityValid: true,
        statusValid: false,
        failureReason: `Statut non actif: ${attestation.status}`,
      },
    })

    return {
      status: 'INVALID',
      title: 'Attestation non active',
      message: `L'attestation existe mais son statut actuel (${attestation.status}) ne permet pas la vérification publique.`,
      details: null,
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CAS 4 : Signature manquante
  // ═══════════════════════════════════════════════════════════════
  if (!attestation.signature) {
    await prisma.verificationLog.create({
      data: {
        ...logData,
        status: 'INVALID',
        signatureValid: false,
        integrityValid: false,
        statusValid: true,
        failureReason: 'Signature manquante',
      },
    })

    return {
      status: 'INVALID',
      title: 'Attestation invalide',
      message:
        "Aucune signature numérique n'est associée à ce document.",
      details: null,
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CAS 5 : Vérifier la signature Ed25519
  //          → On passe l'attestation COMPLÈTE (avec student)
  //          → verifySignature() recalcule le hash avec TOUS les
  //            champs signés (mention, domaine, parcours, etc.)
  // ═══════════════════════════════════════════════════════════════
  const { valid, hash } = verifySignature(
    attestation,
    attestation.signature.signature
  )

  // ─── Signature invalide ───
  if (!valid) {
    await prisma.verificationLog.create({
      data: {
        ...logData,
        status: 'INVALID',
        signatureValid: false,
        integrityValid: false,
        statusValid: true,
        failureReason: 'Signature invalide',
      },
    })

    // 🚨 Alerte sécurité
    await prisma.securityEvent.create({
      data: {
        type: 'INVALID_SIGNATURE',
        severity: 'HIGH',
        description: `Signature invalide pour ${attestation.attestationNumber}`,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        metadata: {
          attestationId: attestation.id,
          expectedHash: attestation.signature.hash,
          actualHash: hash,
        },
      },
    })

    return {
      status: 'INVALID',
      title: 'Attestation invalide',
      message:
        'La signature numérique est invalide. Le document est potentiellement modifié ou falsifié.',
      details: null,
    }
  }

  // ─── Intégrité compromise ───
  const integrityValid = hash === attestation.signature.hash

  if (!integrityValid) {
    await prisma.verificationLog.create({
      data: {
        ...logData,
        status: 'INVALID',
        signatureValid: true,
        integrityValid: false,
        statusValid: true,
        failureReason: 'Intégrité compromise',
      },
    })

    // 🚨 Alerte sécurité
    await prisma.securityEvent.create({
      data: {
        type: 'SUSPICIOUS_ACTIVITY',
        severity: 'HIGH',
        description: `Intégrité compromise pour ${attestation.attestationNumber}`,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        metadata: {
          attestationId: attestation.id,
          expectedHash: attestation.signature.hash,
          actualHash: hash,
        },
      },
    })

    return {
      status: 'INVALID',
      title: 'Attestation invalide',
      message:
        'Les données ont été modifiées après signature. Le document ne peut pas être considéré comme authentique.',
      details: null,
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CAS 6 : ✅ SUCCÈS
  // ═══════════════════════════════════════════════════════════════
  await prisma.verificationLog.create({
    data: {
      ...logData,
      status: 'SUCCESS',
      signatureValid: true,
      integrityValid: true,
      statusValid: true,
    },
  })

  return {
    status: 'SUCCESS',
    title: 'Attestation authentique',
    message:
      "Ce document est valide, son intégrité est confirmée et sa signature numérique est authentique.",
    details: buildDetails(attestation),
  }
}

// ═══════════════════════════════════════════════════════════════
// BUILD DETAILS
// ═══════════════════════════════════════════════════════════════

function buildDetails(att) {
  return {
    attestationNumber: att.attestationNumber,
    verificationCode: att.verificationCode,
    status: att.status,
    student: `${att.student.firstName} ${att.student.lastName}`,
    studentFirstName: att.student.firstName,
    studentLastName: att.student.lastName,
    matricule: att.student.matricule,
    dateOfBirth: att.student.dateOfBirth,
    placeOfBirth: att.student.placeOfBirth,
    formation: att.formation,
    level: att.level,
    diploma: att.diploma,
    domaine: att.domaine,
    mention: att.mention,
    mention1: att.mention1,
    parcours: att.parcours,
    academicYear: att.academicYear,
    establishment: att.establishment,
    issueDate: att.issueDate,
    deliveredAt: att.deliveredAt,
    signedAt: att.signedAt,
    currentHash: att.currentHash,
  }
}