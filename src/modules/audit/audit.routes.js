// backend/src/modules/audit/audit.routes.js
import { Router } from 'express'
import * as ctrl from './audit.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'

const router = Router()
router.use(authenticate)

// ⚠️ Routes /all AVANT /:id
router.delete('/all', requirePermission('audit:delete'), ctrl.deleteAllController)

router.get('/', requirePermission('audit:read'), ctrl.listController)
router.get('/:id', requirePermission('audit:read'), ctrl.getController)
router.delete('/:id', requirePermission('audit:delete'), ctrl.deleteController)

export default router