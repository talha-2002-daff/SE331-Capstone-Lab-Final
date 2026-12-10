const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === '';
}

function validateSignupRequired({ name, email, password }) {
  if (isBlank(name)) return 'Name is required';
  if (isBlank(email)) return 'Email is required';
  if (typeof password !== 'string' || password === '') return 'Password is required';
  return null;
}

function validateName(name) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 50) {
    return 'Name must be between 2 and 50 characters';
  }
  return null;
}

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return 'A valid email is required';
  }
  return null;
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return 'Password is too long (maximum 72 bytes)';
  }
  if (!/\d/.test(password)) {
    return 'Password must contain at least one number';
  }
  return null;
}

module.exports = { validateSignupRequired, validateName, validateEmail, validatePassword };
