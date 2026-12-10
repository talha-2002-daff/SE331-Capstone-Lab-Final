const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'token';
const SESSION_DURATION_MS = 30 * 60 * 1000;

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), tv: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: '30m'
  });
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
  };
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SESSION_DURATION_MS });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

module.exports = { COOKIE_NAME, SESSION_DURATION_MS, signToken, setAuthCookie, clearAuthCookie };
