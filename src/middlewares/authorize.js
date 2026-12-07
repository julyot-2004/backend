import { ApiError } from '../utils/ApiError.js'

/**
 * Vérifie que l'utilisateur a au moins un des rôles
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Non authentifié'))

    const hasRole = req.user.roles.some((r) => roles.includes(r))
    if (!hasRole) {
      return next(new ApiError(403, 'Accès refusé — rôle insuffisant'))
    }
    next()
  }
}

/**
 * Vérifie que l'utilisateur a au moins une des permissions
 */
export function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Non authentifié'))

    const hasPermission = permissions.some((p) =>
      req.user.permissions.includes(p)
    )
    if (!hasPermission) {
      return next(new ApiError(403, 'Accès refusé — permission insuffisante'))
    }
    next()
  }
}