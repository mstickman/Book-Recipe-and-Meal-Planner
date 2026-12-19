const ERROR_NAMES = {
  400: 'ValidationError',
  404: 'NotFound',
  409: 'Conflict',
};

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error(err.stack);
  }
  const message = status >= 500 ? 'Internal Server Error' : err.message;

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({
      error: ERROR_NAMES[status] || 'Error',
      message,
      details: err.details,
    });
  }

  res.status(status).render('error', { title: `Error ${status}`, status, message });
}

module.exports = errorHandler;