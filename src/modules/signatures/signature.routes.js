import { Router } from 'express'
import * as ctrl from './signature.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'

const router = Router()
router.use(authenticate)

router.get('/:attestationId', ctrl.getController)
router.post('/:attestationId/verify', ctrl.verifyController)

export default router