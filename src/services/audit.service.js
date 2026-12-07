import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { ApiError } from '../../utils/ApiError.js'
import { notifyAdmins } from '../notifications/notification.service.js'
import { NOTIFICATION_TYPE } from '../../config/constants.js'
import { logAction } from '../../services/auditLogger.js'   // ⭐ VAOVAO

// ═══════════════════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════════════════

export async function login(email, password, ipAddress, userAgent = null) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      roles: {
        include: {
          role: {
            include: {
              permissions: { include: { permission: true } },
            },
          },
        },
      },
    },
  })

  if (!user) {
    // ⭐ LOGIN_FAILED (user not found)
    await logAction({
      action: 'LOGIN_FAILED',
      description: `Utilisateur introuvable : ${email}`,
      metadata: { email, reason: 'Utilisateur introuvable' },
      ipAddress,
      userAgent,
    })
    throw new ApiError(401, 'Email ou mot de passe incorrect')
  }

  if (user.status === 'SUSPENDED') {
    await logAction({
      userId: user.id,
      action: 'LOGIN_FAILED',
      description: `Compte suspendu : ${email}`,
      metadata: { email, reason: 'Compte suspendu' },
      ipAddress,
      userAgent,
    })
    throw new ApiError(403, 'Compte suspendu')
  }

  if (user.status === 'INACTIVE') {
    await logAction({
      userId: user.id,
      action: 'LOGIN_FAILED',
      description: `Compte inactif : ${email}`,
      metadata: { email, reason: 'Compte inactif' },
      ipAddress,
      userAgent,
    })
    throw new ApiError(403, 'Compte inactif')
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await logAction({
      userId: user.id,
      action: 'LOGIN_FAILED',
      description: `Compte verrouillé : ${email}`,
      metadata: { email, reason: 'Compte verrouillé' },
      ipAddress,
      userAgent,
    })
    throw new ApiError(403, 'Compte temporairement verrouillé')
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash)

  // ═══════════════════════════════════════════════════════════
  // MOT DE PASSE INCORRECT
  // ═══════════════════════════════════════════════════════════
  if (!isPasswordValid) {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: { increment: 1 } },
    })

    // ⭐ LOGIN_FAILED — ZAVA-DEHIBE
    await logAction({
      userId: user.id,
      action: 'LOGIN_FAILED',
      entityType: 'USER',
      entityId: user.id,
      description: `Mot de passe incorrect pour ${email} (tentative #${updatedUser.failedLoginAttempts})`,
      metadata: {
        email,
        attempts: updatedUser.failedLoginAttempts,
        reason: 'Mot de passe incorrect',
      },
      ipAddress,
      userAgent,
    })

    console.log(`🔴 [AUDIT] LOGIN_FAILED : ${email} (#${updatedUser.failedLoginAttempts})`)

    if (updatedUser.failedLoginAttempts >= 3) {
      try {
        await notifyAdmins({
          type: NOTIFICATION_TYPE.SECURITY_ALERT,
          title: '⚠️ Alerte de sécurité',
          message: `${updatedUser.failedLoginAttempts} tentatives échouées pour ${email} depuis ${ipAddress || 'IP inconnue'}.`,
          link: '/admin/security',
        })
      } catch (err) {
        console.error('Notification error:', err.message)
      }

      // ⭐ SecurityEvent
      try {
        await prisma.securityEvent.create({
          data: {
            userId: user.id,
            type: 'MULTIPLE_FAILED_LOGINS',
            severity: 'HIGH',
            description: `${updatedUser.failedLoginAttempts} tentatives pour ${email}`,
            ipAddress,
            userAgent,
            metadata: { attempts: updatedUser.failedLoginAttempts },
          },
        })
      } catch (err) {
        console.error('SecurityEvent error:', err.message)
      }
    }

    throw new ApiError(401, 'Email ou mot de passe incorrect')
  }

  // ═══════════════════════════════════════════════════════════
  // CONNEXION RÉUSSIE
  // ═══════════════════════════════════════════════════════════
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
      lastLoginIp: ipAddress,
    },
  })

  // ⭐ LOGIN — Voatahiry
  await logAction({
    userId: user.id,
    action: 'LOGIN',
    entityType: 'USER',
    entityId: user.id,
    description: `Connexion réussie : ${user.firstName} ${user.lastName}`,
    metadata: { email },
    ipAddress,
    userAgent,
  })

  console.log(`🟢 [AUDIT] LOGIN : ${email}`)

  const roles = user.roles.map((ur) => ur.role.name)
  const permissions = [
    ...new Set(
      user.roles.flatMap((ur) =>
        ur.role.permissions.map((rp) => rp.permission.name)
      )
    ),
  ]

  const accessToken = jwt.sign(
    { userId: user.id, email: user.email },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpires }
  )

  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh' },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpires }
  )

  return {
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      status: user.status,
      roles: roles.map((name) => ({ name })),
      permissions,
    },
    accessToken,
    refreshToken,
  }
}

// ═══════════════════════════════════════════════════════════════
// ME
// ═══════════════════════════════════════════════════════════════

export async function me(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: {
        include: {
          role: {
            include: { permissions: { include: { permission: true } } },
          },
        },
      },
    },
  })

  if (!user) throw new ApiError(404, 'Utilisateur introuvable')

  const roles = user.roles.map((ur) => ur.role.name)
  const permissions = [
    ...new Set(
      user.roles.flatMap((ur) =>
        ur.role.permissions.map((rp) => rp.permission.name)
      )
    ),
  ]

  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    status: user.status,
    roles: roles.map((name) => ({ name })),
    permissions,
  }
}

// ═══════════════════════════════════════════════════════════════
// CHANGE PASSWORD
// ═══════════════════════════════════════════════════════════════

export async function changePassword(userId, currentPassword, newPassword, ipAddress, userAgent) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new ApiError(404, 'Utilisateur introuvable')

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash)
  if (!isValid) {
    await logAction({
      userId,
      action: 'SECURITY_ACTION',
      description: 'Changement de mot de passe échoué',
      metadata: { reason: 'Mot de passe actuel incorrect' },
      ipAddress,
      userAgent,
    })
    throw new ApiError(400, 'Mot de passe actuel incorrect')
  }

  const newHash = await bcrypt.hash(newPassword, env.bcryptRounds)

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  })

  await logAction({
    userId,
    action: 'PASSWORD_CHANGED',
    entityType: 'USER',
    entityId: userId,
    description: 'Mot de passe modifié',
    ipAddress,
    userAgent,
  })

  return true
}