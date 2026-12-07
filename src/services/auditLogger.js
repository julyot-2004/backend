// backend/src/services/auditLogger.js
import { prisma } from '../config/database.js'
import logger from '../config/logger.js'

// ═══════════════════════════════════════════════════════════════
// LOG ACTION — Enregistre une action dans le journal d'audit
// ═══════════════════════════════════════════════════════════════

export async function logAction({
  userId = null,
  attestationId = null,
  action,
  entityType = null,
  entityId = null,
  description = null,
  metadata = null,
  ipAddress = null,
  userAgent = null,
}) {
  try {
    const log = await prisma.auditLog.create({
      data: {
        userId,
        attestationId,
        action,
        entityType,
        entityId,
        description,
        metadata: metadata || undefined,
        ipAddress,
        userAgent,
      },
    })

    // Log dans la console (dev)
    if (process.env.NODE_ENV === 'development') {
      console.log(`📋 [AUDIT] ${action} — ${log.id}`)
    }

    return log
  } catch (err) {
    logger.error('Audit service error:', err.message)
    return null
  }
}

// ═══════════════════════════════════════════════════════════════
// LOG SECURITY EVENT — Enregistre un événement de sécurité
// ═══════════════════════════════════════════════════════════════

export async function logSecurityEvent({
  userId = null,
  type,
  severity = 'LOW',
  description = null,
  metadata = null,
  ipAddress = null,
  userAgent = null,
}) {
  try {
    const event = await prisma.securityEvent.create({
      data: {
        userId,
        type,
        severity,
        description,
        metadata: metadata || undefined,
        ipAddress,
        userAgent,
      },
    })

    if (process.env.NODE_ENV === 'development') {
      console.log(`🚨 [SECURITY] ${type} — ${event.id}`)
    }

    return event
  } catch (err) {
    logger.error('SecurityEvent service error:', err.message)
    return null
  }
}

export default { logAction, logSecurityEvent }