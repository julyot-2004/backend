import { Router } from 'express'
import * as ctrl from './verification.controller.js'
import { verifyLimiter } from '../../middlewares/rateLimiter.js'

const router = Router()

// ─── PUBLIC — Pas d'authentification ───
router.post('/', verifyLimiter, ctrl.verifyController)
router.get('/:code', verifyLimiter, ctrl.verifyByCodeController)

export default router