import bcrypt from 'bcrypt'
import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { ApiError } from '../../utils/ApiError.js'
import { notifyAdmins } from '../notifications/notification.service.js'
import { NOTIFICATION_TYPE } from '../../config/constants.js'

// ═══════════════════════════════════════════════════════════════
// LIST USERS
// ═══════════════════════════════════════════════════════════════

export async function listUsers({ search, role, status, page = 1, limit = 50 }) {
  const where = {}

  if (search) {
    where.OR = [
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { email: { contains: search } },
    ]
  }

  if (status) where.status = status

  if (role) {
    where.roles = {
      some: { role: { name: role } },
    }
  }

  const pageNum = parseInt(page) || 1
  const limitNum = parseInt(limit) || 50

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        roles: { include: { role: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.user.count({ where }),
  ])

  return {
    data: users.map((u) => ({
      id: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      status: u.status,
      role: u.roles[0]?.role.name || null,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    })),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  }
}

// ═══════════════════════════════════════════════════════════════
// GET USER
// ═══════════════════════════════════════════════════════════════

export async function getUser(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: { roles: { include: { role: true } } },
  })
  if (!user) throw new ApiError(404, 'Utilisateur introuvable')

  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    status: user.status,
    role: user.roles[0]?.role.name || null,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  }
}

// ═══════════════════════════════════════════════════════════════
// CREATE USER
// ═══════════════════════════════════════════════════════════════

export async function createUser(data) {
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
  })
  if (existing) throw new ApiError(400, 'Email déjà utilisé')

  const role = await prisma.role.findUnique({
    where: { name: data.role || 'ADMIN' },
  })
  if (!role) throw new ApiError(400, 'Rôle introuvable')

  const passwordHash = await bcrypt.hash(data.password, env.bcryptRounds)

  const user = await prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash,
      status: data.status || 'ACTIVE',
      roles: {
        create: { roleId: role.id },
      },
    },
  })

  // ═══════════════════════════════════════════════════════════
  // 🔔 NOTIFICATION
  // ═══════════════════════════════════════════════════════════
  try {
    await notifyAdmins({
      type: NOTIFICATION_TYPE.USER_CREATED,
      title: 'Nouvel utilisateur créé',
      message: `${data.firstName} ${data.lastName} (${data.email}) ajouté avec le rôle ${data.role || 'ADMIN'}.`,
      link: '/admin/users',
    })
  } catch (err) {
    console.error('Notification error:', err.message)
  }

  return getUser(user.id)
}

// ═══════════════════════════════════════════════════════════════
// UPDATE USER
// ═══════════════════════════════════════════════════════════════

export async function updateUser(id, data) {
  const updateData = {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    status: data.status,
  }

  if (data.password) {
    updateData.passwordHash = await bcrypt.hash(data.password, env.bcryptRounds)
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
  })

  // Met à jour le rôle si changé
  if (data.role) {
    const role = await prisma.role.findUnique({
      where: { name: data.role },
    })
    if (role) {
      await prisma.userRole.deleteMany({ where: { userId: id } })
      await prisma.userRole.create({
        data: { userId: id, roleId: role.id },
      })
    }
  }

  return getUser(user.id)
}

// ═══════════════════════════════════════════════════════════════
// DELETE USER
// ═══════════════════════════════════════════════════════════════

export async function deleteUser(id) {
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) throw new ApiError(404, 'Utilisateur introuvable')

  await prisma.user.delete({ where: { id } })
  return true
}

// ═══════════════════════════════════════════════════════════════
// TOGGLE STATUS
// ═══════════════════════════════════════════════════════════════

export async function toggleUserStatus(id) {
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) throw new ApiError(404, 'Utilisateur introuvable')

  const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  await prisma.user.update({
    where: { id },
    data: { status: newStatus },
  })

  return getUser(id)
}