import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import PasswordInput from '../components/PasswordInput';
import { validateEmail, validateName, validatePassword } from '../validation';

function validateSignupForm(form) {
  if (!form.name.trim()) return 'Name is required';
  if (!form.email.trim()) return 'Email is required';
  if (!form.password) return 'Password is required';
  return (
    validateName(form.name) ||
    validateEmail(form.email) ||
    validatePassword(form.password) ||
    (form.password !== form.confirm ? 'Passwords do not match' : '')
  );
}

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const message = validateSignupForm(form);
    if (message) return setError(message);

    setError('');
    setSubmitting(true);
    const res = await apiRequest('/auth/signup', 'POST', {
      name: form.name,
      email: form.email,
      password: form.password
    });
    setSubmitting(false);
    if (!res.success) return setError(res.message);
    navigate('/login', { state: { notice: res.message, email: res.data.user.email } });
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Create account</h2>
      {error && <p className="error">{error}</p>}
      <label>Name<input name="name" value={form.name} onChange={handleChange} autoComplete="name" /></label>
      <label>Email<input name="email" type="email" value={form.email} onChange={handleChange} autoComplete="email" /></label>
      <PasswordInput label="Password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
      <small>At least 8 characters, including a number.</small>
      <PasswordInput label="Confirm password" name="confirm" value={form.confirm} onChange={handleChange} autoComplete="new-password" />
      <button type="submit" disabled={submitting}>{submitting ? 'Creating account...' : 'Sign up'}</button>
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}
