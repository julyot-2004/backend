import { ApiError } from '../utils/ApiError.js'

/**
 * Valide le body d'une requête avec un schéma Zod
 */
export function validate(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body)
      next()
    } catch (err) {
      if (err.errors) {
        const messages = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`)
        return next(new ApiError(400, messages.join(', ')))
      }
      next(err)
    }
  }
}

/**
 * Valide les query params
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    try {
      req.query = schema.parse(req.query)
      next()
    } catch (err) {
      if (err.errors) {
        const messages = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`)
        return next(new ApiError(400, messages.join(', ')))
      }
      next(err)
    }
  }
}