// backend/src/modules/dashboard/dashboard.service.js
import { prisma } from '../../config/database.js'

export async function getStats() {
  const [
    totalStudents,
    totalAttestations,
    activeAttestations,
    revokedAttestations,
    totalVerifications,
    successfulVerifications,
    failedVerifications,
    drafts,
    signed,
    pendingSecurity,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.attestation.count(),
    prisma.attestation.count({ where: { status: 'ACTIVE' } }),
    prisma.attestation.count({ where: { status: 'REVOKED' } }),
    prisma.verificationLog.count(),
    prisma.verificationLog.count({ where: { status: 'SUCCESS' } }),
    prisma.verificationLog.count({ where: { status: { in: ['FAILED', 'INVALID'] } } }),
    prisma.attestation.count({ where: { status: 'DRAFT' } }),
    prisma.attestation.count({ where: { status: 'SIGNED' } }),
    prisma.securityEvent.count({ where: { resolved: false } }),
  ])

  const successRate =
    totalVerifications > 0
      ? Math.round((successfulVerifications / totalVerifications) * 100)
      : 100

  return {
    totalStudents,
    totalAttestations,
    activeAttestations,
    revokedAttestations,
    totalVerifications,
    successfulVerifications,
    failedVerifications,
    drafts,
    signed,
    pendingSecurity,
    successRate,
  }
}

export async function getRecentActivity(limit = 10) {
  const logs = await prisma.auditLog.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  })

  return logs.map((l) => ({
    id: l.id,
    action: l.action,
    description: l.description,
    createdAt: l.createdAt,
    user: l.user ? `${l.user.firstName} ${l.user.lastName}` : 'Système',
  }))
}


export async function getAttestationsByMonth() {
  const result = await prisma.$queryRaw`
    SELECT
      DATE_FORMAT(createdAt, '%Y-%m') as month,
      COUNT(*) as count
    FROM attestations
    WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
    GROUP BY month
    ORDER BY month ASC
  `

  return result.map((row) => ({
    month: String(row.month),
    count: Number(row.count),
  }))
}


export async function getVerificationsByMonth() {
  const result = await prisma.$queryRaw`
    SELECT
      DATE_FORMAT(verifiedAt, '%Y-%m') as month,
      COUNT(*) as count,
      SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) as success
    FROM verification_logs
    WHERE verifiedAt >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
    GROUP BY month
    ORDER BY month ASC
  `

  return result.map((row) => ({
    month: String(row.month),
    count: Number(row.count),
    success: Number(row.success || 0),
  }))
}