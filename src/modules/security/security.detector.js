import { prisma } from '../../config/database.js'
import { SECURITY_EVENT_TYPE } from '../../config/constants.js'

// ═══════════════════════════════════════════════════════════════
// DÉTECTION ANOMALIES
// ═══════════════════════════════════════════════════════════════

export async function detectAnomalies(userId) {
  const now = new Date()
  const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000)
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)

  const events = []

  try {
    // ─── Vérifications excessives (5 min) ───
    const recentVerifications = await prisma.verificationLog.count({
      where: { userId, verifiedAt: { gte: fiveMinAgo } },
    })

    if (recentVerifications > 20) {
      events.push({
        type: SECURITY_EVENT_TYPE.EXCESSIVE_VERIFICATIONS,
        severity: 'MEDIUM',
        description: `${recentVerifications} vérifications en 5 minutes`,
      })
    }

    // ─── Logins échoués multiples (1h) ───
    const recentFailedLogins = await prisma.securityEvent.count({
      where: {
        userId,
        type: SECURITY_EVENT_TYPE.FAILED_LOGIN,
        createdAt: { gte: oneHourAgo },
      },
    })

    if (recentFailedLogins >= 5) {
      events.push({
        type: SECURITY_EVENT_TYPE.MULTIPLE_FAILED_LOGINS,
        severity: 'HIGH',
        description: `${recentFailedLogins} tentatives de connexion échouées en 1 heure`,
      })
    }

    // ─── Accès non autorisés (1h) ───
    const unauthorizedAccess = await prisma.securityEvent.count({
      where: {
        userId,
        type: SECURITY_EVENT_TYPE.UNAUTHORIZED_ACCESS,
        createdAt: { gte: oneHourAgo },
      },
    })

    if (unauthorizedAccess >= 3) {
      events.push({
        type: SECURITY_EVENT_TYPE.SUSPICIOUS_ACTIVITY,
        severity: 'HIGH',
        description: `${unauthorizedAccess} tentatives d'accès non autorisé`,
      })
    }
  } catch (err) {
    console.error('detectAnomalies error:', err.message)
  }

  return events
}

// ═══════════════════════════════════════════════════════════════
// RECORD SECURITY EVENT
// ═══════════════════════════════════════════════════════════════

export async function recordSecurityEvent({
  userId = null,
  type,
  severity = 'LOW',
  description = null,
  ipAddress = null,
  userAgent = null,
  metadata = null,
}) {
  try {
    return await prisma.securityEvent.create({
      data: {
        userId,
        type,
        severity,
        description,
        ipAddress,
        userAgent,
        metadata,
      },
    })
  } catch (err) {
    console.error('recordSecurityEvent error:', err.message)
    return null
  }
}