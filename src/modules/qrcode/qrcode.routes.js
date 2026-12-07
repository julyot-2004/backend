import { Router } from 'express'
import * as ctrl from './qrcode.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'

const router = Router()
router.use(authenticate)

router.post('/:id/generate', ctrl.generateController)

export default router