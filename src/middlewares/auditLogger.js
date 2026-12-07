import { prisma } from '../config/database.js'
import logger from '../config/logger.js'

export function auditLog(action, options = {}) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res)

    res.json = function (body) {
      if (res.statusCode < 400) {
        prisma.auditLog
          .create({
            data: {
              userId: req.user?.id,
              action,
              entityType: options.entityType || null,
              entityId: options.getEntityId?.(req, body) || null,
              description: options.description || null,
              metadata: options.metadata || null,
              ipAddress: req.ip,
              userAgent: req.headers['user-agent'],
            },
          })
          .catch((err) => logger.error('Audit log error:', err.message))
      }
      return originalJson(body)
    }

    next()
  }
}

export async function createAuditLog(data) {
  try {
    return await prisma.auditLog.create({ data })
  } catch (err) {
    logger.error('Audit log error:', err.message)
    return null
  }
}