import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import { validateEmail } from '../validation';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const [form, setForm] = useState({ email: state.email || '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const message =
      (!form.email.trim() ? 'Email is required' : '') ||
      validateEmail(form.email) ||
      (!form.password ? 'Password is required' : '');
    if (message) return setError(message);

    setError('');
    setSubmitting(true);
    const res = await login(form.email, form.password);
    setSubmitting(false);
    if (!res.success) return setError(res.message);
    navigate('/profile', { replace: true });
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Log in</h2>
      {state.notice && !error && <p className="success">{state.notice}</p>}
      {error && <p className="error">{error}</p>}
      <label>Email<input name="email" type="email" value={form.email} onChange={handleChange} autoComplete="email" /></label>
      <PasswordInput label="Password" name="password" value={form.password} onChange={handleChange} autoComplete="current-password" />
      <button type="submit" disabled={submitting}>{submitting ? 'Logging in...' : 'Log in'}</button>
      <p>No account yet? <Link to="/signup">Sign up</Link></p>
    </form>
  );
}
