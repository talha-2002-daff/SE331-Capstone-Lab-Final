const { sendError } = require('../utils/response');

function notFound(req, res) {
  return sendError(res, 404, 'Route not found');
}

function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Invalid JSON body');
  }
  if (err.status >= 400 && err.status < 500) {
    return sendError(res, err.status, 'Invalid request');
  }
  console.error(err.message);
  return sendError(res, 500, 'Something went wrong. Please try again later');
}

module.exports = { notFound, errorHandler };
