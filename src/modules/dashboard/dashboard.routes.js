import { Router } from 'express'
import * as ctrl from './dashboard.controller.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { requirePermission } from '../../middlewares/authorize.js'

const router = Router()
router.use(authenticate)

router.get('/stats', requirePermission('dashboard:read'), ctrl.statsController)
router.get('/activity', requirePermission('dashboard:read'), ctrl.activityController)
router.get('/charts', requirePermission('dashboard:read'), ctrl.chartsController)

export default router