import { authenticate } from '../../middlewares/authenticate.js'
import { requireRole, requirePermission } from '../../middlewares/authorize.js'

export const authGuard = authenticate
export const adminGuard = [authenticate, requireRole('ADMIN')]
export const verifierGuard = [authenticate, requireRole('ADMIN', 'VERIFIER')]
export { requireRole, requirePermission }