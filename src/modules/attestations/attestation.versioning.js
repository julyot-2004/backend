// backend/src/modules/attestations/attestation.versioning.js
import { prisma } from '../../config/database.js'
import { hashObject } from '../../utils/hash.js'

export async function createVersion(attestationId, snapshot, userId) {
  const last = await prisma.attestationVersion.findFirst({
    where: { attestationId },
    orderBy: { versionNumber: 'desc' },
  })

  const versionNumber = (last?.versionNumber || 0) + 1
  const hash = hashObject(snapshot)

  return prisma.attestationVersion.create({
    data: {
      attestationId,
      versionNumber,
      dataSnapshot: snapshot,
      hash,
      createdById: userId,
    },
  })
}

export async function listVersions(attestationId) {
  return prisma.attestationVersion.findMany({
    where: { attestationId },
    orderBy: { versionNumber: 'desc' },
  })
}