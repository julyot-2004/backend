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
              permissions: {
                include: { permission: true },
              },
            },
          },
        },
      },
    },
  })

  // ═══════════════════════════════════════════════════════════
  // ⭐ USER TSY MISY — LOGIN_FAILED
  // ═══════════════════════════════════════════════════════════
  if (!user) {
    try {
      await logAction({
        userId: null,
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        description: `Utilisateur introuvable : ${email}`,
        metadata: { email, reason: 'Utilisateur introuvable' },
        ipAddress,
        userAgent,
      })
      console.log(`🔴 [AUDIT] LOGIN_FAILED (user not found): ${email}`)
    } catch (err) {
      console.error('❌ [AUDIT] error:', err.message)
    }

    throw new ApiError(401, 'Email ou mot de passe incorrect')
  }

  // ═══════════════════════════════════════════════════════════
  // ⭐ COMPTE SUSPENDU — LOGIN_FAILED
  // ═══════════════════════════════════════════════════════════
  if (user.status === 'SUSPENDED') {
    try {
      await logAction({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user.id,
        description: `Compte suspendu : ${email}`,
        metadata: { email, reason: 'Compte suspendu' },
        ipAddress,
        userAgent,
      })
    } catch (err) {
      console.error('❌ [AUDIT] error:', err.message)
    }

    throw new ApiError(403, 'Compte suspendu')
  }

  // ═══════════════════════════════════════════════════════════
  // ⭐ COMPTE INACTIF — LOGIN_FAILED
  // ═══════════════════════════════════════════════════════════
  if (user.status === 'INACTIVE') {
    try {
      await logAction({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user.id,
        description: `Compte inactif : ${email}`,
        metadata: { email, reason: 'Compte inactif' },
        ipAddress,
        userAgent,
      })
    } catch (err) {
      console.error('❌ [AUDIT] error:', err.message)
    }

    throw new ApiError(403, 'Compte inactif')
  }

  // ═══════════════════════════════════════════════════════════
  // ⭐ COMPTE VERROUILLÉ — LOGIN_FAILED
  // ═══════════════════════════════════════════════════════════
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    try {
      await logAction({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user.id,
        description: `Compte verrouillé : ${email}`,
        metadata: {
          email,
          reason: 'Compte verrouillé',
          lockedUntil: user.lockedUntil.toISOString(),
        },
        ipAddress,
        userAgent,
      })
    } catch (err) {
      console.error('❌ [AUDIT] error:', err.message)
    }

    throw new ApiError(403, 'Compte temporairement verrouillé')
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash)

  // ═══════════════════════════════════════════════════════════
  // ⭐ MOT DE PASSE INCORRECT — LOGIN_FAILED
  // ═══════════════════════════════════════════════════════════
  if (!isPasswordValid) {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: { increment: 1 },
      },
    })

    // ⭐ LOGIN_FAILED — ZAVA-DEHIBE
    try {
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
      console.log(
        `🔴 [AUDIT] LOGIN_FAILED : ${email} (#${updatedUser.failedLoginAttempts})`
      )
    } catch (err) {
      console.error('❌ [AUDIT] LOGIN_FAILED error:', err.message)
    }

    // 🔔 NOTIFICATION SECURITY — raha 3+ tentatives échouées
    if (updatedUser.failedLoginAttempts >= 3) {
      try {
        await notifyAdmins({
          type: NOTIFICATION_TYPE.SECURITY_ALERT,
          title: '⚠️ Alerte de sécurité',
          message: `${updatedUser.failedLoginAttempts} tentatives de connexion échouées pour ${user.email} depuis ${ipAddress || 'IP inconnue'}.`,
          link: '/admin/security',
        })
      } catch (err) {
        console.error('Notification error:', err.message)
      }

      // ⭐ SecurityEvent (optionnel)
      try {
        await prisma.securityEvent.create({
          data: {
            userId: user.id,
            type: 'MULTIPLE_FAILED_LOGINS',
            severity: 'HIGH',
            description: `${updatedUser.failedLoginAttempts} tentatives échouées pour ${email}`,
            ipAddress: ipAddress || null,
            userAgent: userAgent || null,
            metadata: { attempts: updatedUser.failedLoginAttempts },
          },
        })
        console.log(
          `🚨 [SECURITY] MULTIPLE_FAILED_LOGINS : ${email} (${updatedUser.failedLoginAttempts})`
        )
      } catch (err) {
        console.error('❌ SecurityEvent error:', err.message)
      }

      // 🔒 Verrouillage après 5 tentatives (15 min)
      if (updatedUser.failedLoginAttempts >= 5) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              lockedUntil: new Date(Date.now() + 15 * 60 * 1000),
            },
          })

          await prisma.securityEvent.create({
            data: {
              userId: user.id,
              type: 'ACCOUNT_LOCKED',
              severity: 'HIGH',
              description: `Compte verrouillé pour 15 minutes après 5 tentatives`,
              ipAddress: ipAddress || null,
              userAgent: userAgent || null,
            },
          })

          console.log(`🔒 [SECURITY] ACCOUNT_LOCKED : ${email}`)
        } catch (err) {
          console.error('❌ Lock account error:', err.message)
        }
      }
    }

    throw new ApiError(401, 'Email ou mot de passe incorrect')
  }

  // ═══════════════════════════════════════════════════════════
  // ⭐ CONNEXION RÉUSSIE — LOGIN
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
  try {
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
  } catch (err) {
    console.error('❌ [AUDIT] LOGIN error:', err.message)
  }

  // Extrait rôles et permissions
  const roles = user.roles.map((ur) => ur.role.name)
  const permissions = [
    ...new Set(
      user.roles.flatMap((ur) =>
        ur.role.permissions.map((rp) => rp.permission.name)
      )
    ),
  ]

  // Génère les tokens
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
            include: {
              permissions: {
                include: { permission: true },
              },
            },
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

export async function changePassword(
  userId,
  currentPassword,
  newPassword,
  ipAddress = null,
  userAgent = null
) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new ApiError(404, 'Utilisateur introuvable')

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash)

  // ⭐ Mot de passe actuel incorrect — SECURITY_ACTION
  if (!isValid) {
    try {
      await logAction({
        userId,
        action: 'SECURITY_ACTION',
        entityType: 'USER',
        entityId: userId,
        description: `Changement de mot de passe échoué : mot de passe actuel incorrect`,
        metadata: { reason: 'Mot de passe actuel incorrect' },
        ipAddress,
        userAgent,
      })
    } catch (err) {
      console.error('❌ [AUDIT] error:', err.message)
    }

    throw new ApiError(400, 'Mot de passe actuel incorrect')
  }

  const newHash = await bcrypt.hash(newPassword, env.bcryptRounds)

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  })

  // ⭐ PASSWORD_CHANGED
  try {
    await logAction({
      userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'USER',
      entityId: userId,
      description: 'Mot de passe modifié',
      ipAddress,
      userAgent,
    })
    console.log(`🔑 [AUDIT] PASSWORD_CHANGED : ${user.email}`)
  } catch (err) {
    console.error('❌ [AUDIT] PASSWORD_CHANGED error:', err.message)
  }

  return true
}

// ═══════════════════════════════════════════════════════════════
// LOGOUT
// ═══════════════════════════════════════════════════════════════

export async function logout(userId, ipAddress = null, userAgent = null) {
  if (!userId) return true

  try {
    await logAction({
      userId,
      action: 'LOGOUT',
      entityType: 'USER',
      entityId: userId,
      description: 'Déconnexion',
      ipAddress,
      userAgent,
    })
    console.log(`🟡 [AUDIT] LOGOUT : ${userId}`)
  } catch (err) {
    console.error('❌ [AUDIT] LOGOUT error:', err.message)
  }

  return true
}