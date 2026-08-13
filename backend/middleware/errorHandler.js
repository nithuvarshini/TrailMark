// middleware/errorHandler.js

// 404 handler - for any route that doesn't match
function notFoundHandler(req, res, _next) {
  res.status(404).json({
    error: 'Not Found',
    message: `The route ${req.method} ${req.originalUrl} does not exist on this server.`,
  });
}

// Generic error handler - catches thrown/passed errors from any route
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  console.error('[error]', err.message);

  if (err.name === 'MulterError') {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.publicMessage || 'Something went wrong on the server.',
    ...(process.env.NODE_ENV !== 'production' ? { details: err.message } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
