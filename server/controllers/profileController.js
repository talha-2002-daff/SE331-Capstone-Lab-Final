const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');
const { validateName, validatePassword } = require('../utils/validators');
const { clearAuthCookie } = require('../utils/token');
const { publicUser } = require('./authController');

function getProfile(req, res) {
  return sendSuccess(res, 200, 'Profile fetched', { user: publicUser(req.user) });
}

async function updateProfile(req, res) {
  const { name } = req.body || {};
  const error = validateName(name);
  if (error) return sendError(res, 400, error);

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: name.trim() },
    { returnDocument: 'after', runValidators: true }
  );
  if (!user) return sendError(res, 404, 'User not found');
  return sendSuccess(res, 200, 'Profile updated successfully', { user: publicUser(user) });
}

async function changePassword(req, res) {
  const { oldPassword, newPassword } = req.body || {};
  if (typeof oldPassword !== 'string' || !oldPassword) {
    return sendError(res, 400, 'Old password is required');
  }
  const error = validatePassword(newPassword);
  if (error) return sendError(res, 400, error);

  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!user) return sendError(res, 404, 'User not found');

  const matches = await bcrypt.compare(oldPassword, user.password);
  if (!matches) return sendError(res, 400, 'Old password is incorrect');

  const sameAsOld = await bcrypt.compare(newPassword, user.password);
  if (sameAsOld) return sendError(res, 400, 'New password must be different from the old password');

  user.password = await bcrypt.hash(newPassword, 10);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  clearAuthCookie(res);
  return sendSuccess(res, 200, 'Password changed successfully. Please log in again');
}

module.exports = { getProfile, updateProfile, changePassword };
