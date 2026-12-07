import { Router } from 'express'
import * as ctrl from './auth.controller.js'
import { validate } from '../../middlewares/validate.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { loginLimiter } from '../../middlewares/rateLimiter.js'
import { loginSchema, changePasswordSchema } from './auth.validation.js'

const router = Router()

router.post('/login', loginLimiter, validate(loginSchema), ctrl.loginController)
router.post('/logout', ctrl.logoutController)
router.get('/me', authenticate, ctrl.meController)
router.post('/change-password', authenticate, ctrl.changePasswordController)

export default router