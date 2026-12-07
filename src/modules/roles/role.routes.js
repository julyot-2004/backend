import { Router } from 'express'
import * as ctrl from './role.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'
import { validate } from '../../middlewares/validate.js'
import { createRoleSchema, updateRoleSchema } from './role.validation.js'

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('role:read'), ctrl.listController)
router.get('/:id', requirePermission('role:read'), ctrl.getController)
router.post('/', requirePermission('role:create'), validate(createRoleSchema), ctrl.createController)
router.put('/:id', requirePermission('role:update'), validate(updateRoleSchema), ctrl.updateController)
router.delete('/:id', requirePermission('role:delete'), ctrl.deleteController)

export default router