import { Router } from 'express'
import * as ctrl from './template.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'
import { validate } from '../../middlewares/validate.js'
import { updateTemplateSchema } from './template.validation.js'

const router = Router()
router.use(authenticate)

router.get('/', ctrl.listController)
router.get('/default', ctrl.getDefaultController)
router.get('/:id', ctrl.getController)
router.put('/:id', requirePermission('template:update'), validate(updateTemplateSchema), ctrl.updateController)

export default router