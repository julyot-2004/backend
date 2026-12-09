import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import compression from 'compression'
import cookieParser from 'cookie-parser'

import { env } from './config/env.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { notFound } from './middlewares/notFound.js'
import { requestLogger } from './middlewares/requestLogger.js'
import { generalLimiter } from './middlewares/rateLimiter.js'

import authRoutes from './modules/auth/auth.routes.js'
import userRoutes from './modules/users/user.routes.js'
import roleRoutes from './modules/roles/role.routes.js'
import permissionRoutes from './modules/permissions/permission.routes.js'
import studentRoutes from './modules/students/student.routes.js'
import attestationRoutes from './modules/attestations/attestation.routes.js'
import signatureRoutes from './modules/signatures/signature.routes.js'
import verificationRoutes from './modules/verification/verification.routes.js'
import pdfRoutes from './modules/pdf/pdf.routes.js'
import qrcodeRoutes from './modules/qrcode/qrcode.routes.js'
import templateRoutes from './modules/templates/template.routes.js'
import logoRoutes from './modules/logos/logo.routes.js'
import auditRoutes from './modules/audit/audit.routes.js'
import notificationRoutes from './modules/notifications/notification.routes.js'
import securityRoutes from './modules/security/security.routes.js'
import dashboardRoutes from './modules/dashboard/dashboard.routes.js'

const app = express()

// 🔥 CORRECTION 1: Indispensable pour que express-rate-limit fonctionne sur Render
app.set('trust proxy', 1)

app.use(helmet())
app.use(cors({ origin: env.corsOrigin, credentials: true }))
app.use(generalLimiter)

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())
app.use(compression())

if (env.nodeEnv === 'development') app.use(morgan('dev'))
app.use(requestLogger)

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    env: env.nodeEnv,
  })
})

const API = env.apiPrefix

app.use(`${API}/auth`, authRoutes)
app.use(`${API}/users`, userRoutes)
app.use(`${API}/roles`, roleRoutes)
app.use(`${API}/permissions`, permissionRoutes)
app.use(`${API}/students`, studentRoutes)
app.use(`${API}/attestations`, attestationRoutes)
app.use(`${API}/signatures`, signatureRoutes)
app.use(`${API}/verify`, verificationRoutes)
app.use(`${API}/pdf`, pdfRoutes)
app.use(`${API}/qrcode`, qrcodeRoutes)
app.use(`${API}/templates`, templateRoutes)
app.use(`${API}/logos`, logoRoutes)
app.use(`${API}/audit`, auditRoutes)
app.use(`${API}/notifications`, notificationRoutes)
app.use(`${API}/security`, securityRoutes)
app.use(`${API}/dashboard`, dashboardRoutes)

app.use(notFound)
app.use(errorHandler)

export default app