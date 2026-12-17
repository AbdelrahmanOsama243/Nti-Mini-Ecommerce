const errorHandler = (err, req, res, next) => {
  const statusCode = Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode <= 599
    ? err.statusCode
    : (res.statusCode === 200 ? 500 : res.statusCode);
  const isDevelopment = process.env.NODE_ENV === 'development';

  const errorResponse = {
    success: false,
    message: err.message || 'Internal Server Error',
  };

  if (isDevelopment) {
    errorResponse.stack = err.stack;
  }

  if (err.name === 'ValidationError') {
    errorResponse.message = 'Validation Error';
    errorResponse.details = Object.values(err.errors).map(e => e.message);
  }

  if (err.code === 11000) {
    errorResponse.message = 'Duplicate field value';
    const field = Object.keys(err.keyPattern)[0];
    errorResponse.details = [`${field} already exists`];
  }

  if (err.name === 'CastError') {
    errorResponse.message = 'Invalid ID format';
  }

  res.status(statusCode).json(errorResponse);
};

module.exports = errorHandler;
