import { Router } from 'express'
import * as ctrl from './user.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('user:read'), ctrl.listController)
router.get('/:id', requirePermission('user:read'), ctrl.getController)
router.post('/', requirePermission('user:create'), ctrl.createController)
router.put('/:id', requirePermission('user:update'), ctrl.updateController)
router.delete('/:id', requirePermission('user:delete'), ctrl.deleteController)
router.patch('/:id/status', requirePermission('user:activate'), ctrl.toggleStatusController)

export default router