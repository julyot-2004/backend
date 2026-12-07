// backend/src/modules/security/security.routes.js
import { Router } from 'express'
import * as ctrl from './security.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'

const router = Router()
router.use(authenticate)

// ─── Événements de sécurité ───
router.get(
  '/events',
  requirePermission('security:read'),
  ctrl.listEventsController
)

router.patch(
  '/events/:id/resolve',
  requirePermission('security:update'),
  ctrl.resolveEventController
)

router.patch(
  '/events/:id/reopen',
  requirePermission('security:update'),
  ctrl.reopenEventController
)

// ⭐ DELETE — ZAVA-DEHIBE
router.delete(
  '/events/:id',
  requirePermission('security:delete'),
  ctrl.deleteEventController
)

// ─── Stats ───
router.get(
  '/stats',
  requirePermission('security:read'),
  ctrl.statsController
)

export default router