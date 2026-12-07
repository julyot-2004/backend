import logger from '../config/logger.js'

export function requestLogger(req, res, next) {
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start
    if (process.env.NODE_ENV === 'development') {
      console.log(
        `${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`
      )
    }
  })

  next()
}