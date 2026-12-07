import { Router } from 'express'
import * as ctrl from './pdf.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'

const router = Router()
router.use(authenticate)

router.post('/:id/generate', requirePermission('attestation:read'), ctrl.generateController)
router.get('/:id/download', requirePermission('attestation:download'), ctrl.downloadController)

export default router