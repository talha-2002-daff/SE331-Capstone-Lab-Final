const mongoose = require('mongoose');
const { User } = require('../models');

// STUB LOGIN MIDDLEWARE
// Reads x-user-id / x-user-email header, or falls back to a hard-coded default user.
// When Member 1 merges real JWT/session auth, replace this file in one place.
async function stubAuth(req, res, next) {
  try {
    const userId = req.header('x-user-id');
    const userEmail = req.header('x-user-email');

    let user = null;
    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(401).json({ error: 'Unauthorized: invalid x-user-id format' });
      }
      user = await User.findById(userId).select('-password');
    } else if (userEmail) {
      user = await User.findOne({ email: userEmail.toLowerCase().trim() }).select('-password');
    } else {
      const defaultEmail = process.env.STUB_USER_EMAIL || 'alice@surveybuilder.dev';
      user = await User.findOne({ email: defaultEmail }).select('-password');
    }

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: user not found' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    return res.status(500).json({ error: 'Auth DB error: ' + err.message });
  }
}

module.exports = stubAuth;
