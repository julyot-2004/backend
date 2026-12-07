import { ApiError } from '../utils/ApiError.js'
import logger from '../config/logger.js'
import { env } from '../config/env.js'

export function errorHandler(err, req, res, next) {
  let error = err

  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500
    const message = error.message || 'Erreur serveur'
    error = new ApiError(statusCode, message, false, err.stack)
  }

  if (env.nodeEnv === 'development') {
    logger.error(error.message, { stack: error.stack })
  } else {
    logger.error(error.message)
  }

  const response = {
    success: false,
    message: error.message,
    ...(env.nodeEnv === 'development' && { stack: error.stack }),
  }

  res.status(error.statusCode).json(response)
}