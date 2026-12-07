// src/middleware/error.js
export function notFound(req, res) {
    res.status(404).json({ error: 'Not found', path: req.originalUrl });
  }
  
  // eslint-disable-next-line no-unused-vars
  export function errorHandler(err, req, res, next) {
    console.error('[ERROR]', err);
  
    const status = err.status || err.statusCode || 500;
    const isProd = process.env.NODE_ENV === 'production';
  
    res.status(status).json({
      error: isProd && status === 500 ? 'Internal server error' : err.message,
    });
  }