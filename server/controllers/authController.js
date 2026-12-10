const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');
const { validateSignupRequired, validateName, validateEmail, validatePassword } = require('../utils/validators');
const { signToken, setAuthCookie, clearAuthCookie, SESSION_DURATION_MS } = require('../utils/token');

const DUMMY_HASH = bcrypt.hashSync('dummy-password-1', 10);

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

async function signup(req, res) {
  const { name, email, password } = req.body || {};
  const error =
    validateSignupRequired({ name, email, password }) ||
    validateName(name) ||
    validateEmail(email) ||
    validatePassword(password);
  if (error) return sendError(res, 400, error);

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) return sendError(res, 409, 'An account with this email already exists');

  try {
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hash });
    return sendSuccess(res, 201, 'Account created successfully. Please log in', { user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) return sendError(res, 409, 'An account with this email already exists');
    throw err;
  }
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return sendError(res, 400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password +tokenVersion');
  const valid = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !valid) return sendError(res, 401, 'Invalid email or password');

  setAuthCookie(res, signToken(user));
  return sendSuccess(res, 200, 'Logged in successfully', {
    user: publicUser(user),
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS)
  });
}

function logout(req, res) {
  clearAuthCookie(res);
  return sendSuccess(res, 200, 'Logged out successfully');
}

function me(req, res) {
  return sendSuccess(res, 200, 'Current user fetched', { user: publicUser(req.user) });
}

module.exports = { signup, login, logout, me, publicUser };
