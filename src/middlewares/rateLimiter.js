import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

export const generalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  message: {
    success: false,
    message: 'Trop de requêtes, veuillez réessayer plus tard',
  },
  standardHeaders: true,
  legacyHeaders: false,
})

export const loginLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.loginMax,
  message: {
    success: false,
    message: 'Trop de tentatives de connexion',
  },
  standardHeaders: true,
  legacyHeaders: false,
})

export const verifyLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.verifyMax,
  message: {
    success: false,
    message: 'Trop de vérifications',
  },
  standardHeaders: true,
  legacyHeaders: false,
})