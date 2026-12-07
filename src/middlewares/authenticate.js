import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { prisma } from '../config/database.js'
import { ApiError } from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

export const authenticate = asyncHandler(async (req, res, next) => {
  let token = null

  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1]
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken
  }

  if (!token) {
    throw new ApiError(401, 'Non authentifié')
  }

  try {
    const decoded = jwt.verify(token, env.jwt.accessSecret)

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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

    if (!user) throw new ApiError(401, 'Utilisateur introuvable')
    if (user.status !== 'ACTIVE') throw new ApiError(403, 'Compte inactif ou suspendu')

    // Extrait les rôles et permissions
    const roles = user.roles.map((ur) => ur.role.name)
    const permissions = [
      ...new Set(
        user.roles.flatMap((ur) =>
          ur.role.permissions.map((rp) => rp.permission.name)
        )
      ),
    ]

    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles,
      permissions,
    }

    next()
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      throw new ApiError(401, 'Token invalide')
    }
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Token expiré')
    }
    throw err
  }
})

export default authenticate