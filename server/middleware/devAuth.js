const mongoose = require('mongoose');
const User = require('../models/User');

function isDevAuthEnabled() {
  return process.env.NODE_ENV !== 'production' && process.env.DEV_AUTH_ENABLED === 'true';
}

async function resolveDevUser(req) {
  if (!isDevAuthEnabled()) return null;

  const headerId = req.get('x-dev-user-id');
  const headerEmail = req.get('x-dev-user-email');
  const fallbackEmail = process.env.DEV_USER_EMAIL;

  if (headerId) {
    if (!mongoose.isValidObjectId(headerId)) return null;
    return User.findById(headerId);
  }
  const email = headerEmail || fallbackEmail;
  if (!email) return null;
  return User.findOne({ email: email.toLowerCase().trim() });
}

module.exports = { isDevAuthEnabled, resolveDevUser };
