import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'
import { logAction } from '../../services/audit.service.js'
import { AUDIT_ACTION } from '../../config/constants.js'

export async function revokeAttestation(id, userId, reason, req) {
  const att = await prisma.attestation.findUnique({ where: { id } })
  if (!att) throw new ApiError(404, 'Attestation introuvable')
  if (att.status === 'REVOKED') throw new ApiError(400, 'Déjà révoquée')

  const updated = await prisma.attestation.update({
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
    action: AUDIT_ACTION.REVOKE_ATTESTATION,
    description: `Révocation: ${reason}`,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  })

  return updated
}