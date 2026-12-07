import { Router } from 'express'
import * as ctrl from './permission.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'

const router = Router()
router.use(authenticate)

router.get('/', ctrl.listController)
router.get('/grouped', ctrl.groupedController)

export default router