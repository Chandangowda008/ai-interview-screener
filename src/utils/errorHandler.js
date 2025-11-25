// Centralized error handler middleware for Express

function handleErrors(err, req, res, next) { // eslint-disable-line no-unused-vars
  const status = err.status && Number.isInteger(err.status) ? err.status : 500;
  console.error('Error handled:', err && err.message ? err.message : err);
  res.status(status).json({ error: err.message || 'Internal Server Error' });
}

module.exports = { handleErrors };
