// backend/src/modules/security/security.service.js
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

// ─── LIST ───
export async function listEvents({ limit = 100, resolved, severity, type } = {}) {
  const where = {}
  if (resolved !== undefined) where.resolved = resolved === 'true'
  if (severity) where.severity = severity
  if (type) where.type = type

  const [events, total, unresolved, highSeverity, failedLogins] =
    await Promise.all([
      prisma.securityEvent.findMany({
        where,
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit) || 100,
      }),
      prisma.securityEvent.count({ where }),
      prisma.securityEvent.count({ where: { resolved: false } }),
      prisma.securityEvent.count({
        where: { severity: { in: ['HIGH', 'CRITICAL'] } },
      }),
      prisma.securityEvent.count({ where: { type: 'FAILED_LOGIN' } }),
    ])

  return {
    data: events,
    stats: { total, unresolved, highSeverity, failedLogins },
    pagination: { total, limit: parseInt(limit) || 100 },
  }
}

// ─── RESOLVE ───
export async function resolveEvent(id, userId) {
  const event = await prisma.securityEvent.findUnique({ where: { id } })
  if (!event) throw new ApiError(404, 'Événement introuvable')

  return prisma.securityEvent.update({
    where: { id },
    data: {
      resolved: true,
      resolvedAt: new Date(),
      resolvedBy: userId,
    },
  })
}

// ─── REOPEN ───
export async function reopenEvent(id) {
  const event = await prisma.securityEvent.findUnique({ where: { id } })
  if (!event) throw new ApiError(404, 'Événement introuvable')

  return prisma.securityEvent.update({
    where: { id },
    data: {
      resolved: false,
      resolvedAt: null,
      resolvedBy: null,
    },
  })
}

// ⭐ DELETE — ZAVA-DEHIBE
export async function deleteEvent(id) {
  const event = await prisma.securityEvent.findUnique({ where: { id } })
  if (!event) throw new ApiError(404, 'Événement introuvable')

  await prisma.securityEvent.delete({ where: { id } })
  return true
}

// ─── STATS ───
export async function getStats() {
  const [total, unresolved, highSeverity, failedLogins] = await Promise.all([
    prisma.securityEvent.count(),
    prisma.securityEvent.count({ where: { resolved: false } }),
    prisma.securityEvent.count({
      where: { severity: { in: ['HIGH', 'CRITICAL'] } },
    }),
    prisma.securityEvent.count({ where: { type: 'FAILED_LOGIN' } }),
  ])

  return { total, unresolved, highSeverity, failedLogins }
}