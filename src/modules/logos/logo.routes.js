import { Router } from 'express'
import * as ctrl from './logo.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'
import { uploadLogo } from './logo.upload.js'

const router = Router()
router.use(authenticate)

router.get('/:id', requirePermission('attestation:read'), ctrl.listController)
router.post('/:id/:side', requirePermission('logo:upload'), uploadLogo.single('logo'), ctrl.uploadController)
router.delete('/:id/logos/:logoId', requirePermission('logo:delete'), ctrl.deleteController)

export default router