export function validateName(name) {
  const value = name.trim();
  if (value.length < 2 || value.length > 50) return 'Name must be between 2 and 50 characters';
  return '';
}

export function validateEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'A valid email is required';
  return '';
}

export function validatePassword(password) {
  if (password.length < 8) return 'Password must be at least 8 characters long';
  if (new TextEncoder().encode(password).length > 72) return 'Password is too long (maximum 72 bytes)';
  if (!/\d/.test(password)) return 'Password must contain at least one number';
  return '';
}
