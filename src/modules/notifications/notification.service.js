import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

// ═══════════════════════════════════════════════════════════════
// LIST
// ═══════════════════════════════════════════════════════════════

export async function listNotifications(
  userId,
  { unreadOnly = false, type, page = 1, limit = 30 } = {}
) {
  const where = { userId }
  if (unreadOnly) where.isRead = false
  if (type) where.type = type

  const pageNum = parseInt(page) || 1
  const limitNum = parseInt(limit) || 30

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ])

  return {
    data: notifications,
    unreadCount,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  }
}

// ═══════════════════════════════════════════════════════════════
// MARK AS READ
// ═══════════════════════════════════════════════════════════════

export async function markAsRead(id, userId) {
  const notif = await prisma.notification.findUnique({ where: { id } })
  if (!notif) throw new ApiError(404, 'Notification introuvable')
  if (notif.userId !== userId) throw new ApiError(403, 'Accès refusé')

  return prisma.notification.update({
    where: { id },
    data: { isRead: true, readAt: new Date() },
  })
}

export async function markAllAsRead(userId) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  })
}

// ═══════════════════════════════════════════════════════════════
// DELETE
// ═══════════════════════════════════════════════════════════════

export async function deleteNotification(id, userId) {
  const notif = await prisma.notification.findUnique({ where: { id } })
  if (!notif) throw new ApiError(404, 'Notification introuvable')
  if (notif.userId !== userId) throw new ApiError(403, 'Accès refusé')

  await prisma.notification.delete({ where: { id } })
  return true
}

// ═══════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════

export async function createNotification({
  userId,
  type,
  title,
  message,
  link = null,
}) {
  try {
    return await prisma.notification.create({
      data: { userId, type, title, message, link },
    })
  } catch (err) {
    console.error('createNotification error:', err.message)
    return null
  }
}

// ═══════════════════════════════════════════════════════════════
// NOTIFY ALL ADMINS — helper
// ═══════════════════════════════════════════════════════════════

export async function notifyAdmins({ type, title, message, link = null }) {
  try {
    // Maka ny admins rehetra
    const admins = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        roles: {
          some: {
            role: {
              name: { in: ['ADMIN'] },
            },
          },
        },
      },
      select: { id: true },
    })

    if (admins.length === 0) {
      console.log('⚠️ No admin to notify')
      return []
    }

    // Créer notifications pour tous
    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type,
        title,
        message,
        link,
      })),
    })

    console.log(`✅ Notification sent to ${admins.length} admin(s)`)
    return admins
  } catch (err) {
    console.error('notifyAdmins error:', err.message)
    return []
  }
}