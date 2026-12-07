import { Router } from 'express'
import * as ctrl from './notification.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'

const router = Router()
router.use(authenticate)

router.get('/', ctrl.listController)
router.patch('/read-all', ctrl.markAllReadController)
router.patch('/:id/read', ctrl.markReadController)
router.delete('/:id', ctrl.deleteController)

export default router