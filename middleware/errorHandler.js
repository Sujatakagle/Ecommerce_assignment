const errorHandler = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';
  const errors = err.errors || null;

  const payload = {
    success: false,
    message,
    data: null,
  };

  if (errors) {
    payload.errors = errors;
  }

  res.status(status).json(payload);
};

module.exports = errorHandler;
