// backend/src/modules/audit/audit.service.js
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'
import { ACTION_GROUPS } from '../../config/constants.js'

// ═══════════════════════════════════════════════════════════════
// LIST
// ═══════════════════════════════════════════════════════════════
export async function listAuditLogs({
  search,
  action,
  group,
  userId,
  attestationId,
  from,
  to,
  page = 1,
  limit = 50,
}) {
  const where = {}

  if (action) where.action = action

  if (group && group !== 'ALL' && ACTION_GROUPS[group]) {
    where.action = { in: ACTION_GROUPS[group] }
  }

  if (userId) where.userId = userId
  if (attestationId) where.attestationId = attestationId

  if (from || to) {
    where.createdAt = {}
    if (from) where.createdAt.gte = new Date(from)
    if (to) where.createdAt.lte = new Date(to)
  }

  if (search && search.trim()) {
    const q = search.trim()
    where.OR = [
      { description: { contains: q } },
      { entityType: { contains: q } },
      { entityId: { contains: q } },
      { ipAddress: { contains: q } },
      { action: { contains: q } },
      { user: { firstName: { contains: q } } },
      { user: { lastName: { contains: q } } },
      { user: { email: { contains: q } } },
    ]
  }

  const pageNum = Math.max(parseInt(page) || 1, 1)
  const limitNum = Math.min(Math.max(parseInt(limit) || 50, 1), 200)

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        attestation: {
          select: { id: true, attestationNumber: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.auditLog.count({ where }),
  ])

  return {
    data: logs,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  }
}

// ═══════════════════════════════════════════════════════════════
// GET ONE
// ═══════════════════════════════════════════════════════════════
export async function getAuditLog(id) {
  const log = await prisma.auditLog.findUnique({
    where: { id },
    include: { user: true, attestation: true },
  })
  if (!log) throw new ApiError(404, "Log d'audit introuvable")
  return log
}

// ═══════════════════════════════════════════════════════════════
// DELETE — Un seul log
// ═══════════════════════════════════════════════════════════════
export async function deleteAuditLog(id) {
  const log = await prisma.auditLog.findUnique({ where: { id } })
  if (!log) throw new ApiError(404, "Log d'audit introuvable")

  await prisma.auditLog.delete({ where: { id } })
  return true
}

// ═══════════════════════════════════════════════════════════════
// DELETE ALL — Vider le journal
// ═══════════════════════════════════════════════════════════════
export async function deleteAllAuditLogs() {
  const result = await prisma.auditLog.deleteMany({})
  return { deleted: result.count }
}