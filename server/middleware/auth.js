const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { COOKIE_NAME } = require('../utils/token');
const { resolveDevUser } = require('./devAuth');
const { sendError } = require('../utils/response');

async function authenticate(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];

  if (token) {
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch (error) {
      return sendError(res, 401, 'Session expired or invalid. Please log in again');
    }
    const user = await User.findById(payload.id).select('+tokenVersion');
    if (!user || user.tokenVersion !== payload.tv) {
      return sendError(res, 401, 'Session is no longer valid. Please log in again');
    }
    req.user = user;
    req.authMethod = 'jwt';
    return next();
  }

  const devUser = await resolveDevUser(req);
  if (devUser) {
    req.user = devUser;
    req.authMethod = 'dev';
    return next();
  }

  return sendError(res, 401, 'Authentication required');
}

function requireRole(...roles) {
  return function (req, res, next) {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, 403, 'You do not have permission to perform this action');
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
