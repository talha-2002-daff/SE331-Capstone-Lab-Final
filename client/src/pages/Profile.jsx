import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import { validateName, validatePassword } from '../validation';

export default function Profile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user.name);
  const [nameStatus, setNameStatus] = useState({ error: '', success: '' });
  const [savingName, setSavingName] = useState(false);

  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  function handleAuthFailure(res) {
    if (res.status === 401) {
      setUser(null);
      return true;
    }
    return false;
  }

  async function handleNameSubmit(e) {
    e.preventDefault();
    const error = validateName(name);
    if (error) return setNameStatus({ error, success: '' });

    setSavingName(true);
    const res = await apiRequest('/profile', 'PUT', { name });
    setSavingName(false);
    if (handleAuthFailure(res)) return;
    if (!res.success) return setNameStatus({ error: res.message, success: '' });
    setUser(res.data.user);
    setNameStatus({ error: '', success: res.message });
  }

  function handlePasswordChange(e) {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    const error =
      (!passwords.oldPassword ? 'Old password is required' : '') ||
      validatePassword(passwords.newPassword) ||
      (passwords.newPassword === passwords.oldPassword ? 'New password must be different from the old password' : '') ||
      (passwords.newPassword !== passwords.confirm ? 'New passwords do not match' : '');
    if (error) return setPasswordError(error);

    setPasswordError('');
    setSavingPassword(true);
    const res = await apiRequest('/profile/password', 'PUT', {
      oldPassword: passwords.oldPassword,
      newPassword: passwords.newPassword
    });
    setSavingPassword(false);
    if (handleAuthFailure(res)) return;
    if (!res.success) return setPasswordError(res.message);
    setUser(null);
    navigate('/login', { replace: true, state: { notice: res.message } });
  }

  return (
    <>
      <section className="card">
        <h2>My profile</h2>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.role}</p>
        <form onSubmit={handleNameSubmit} noValidate>
          {nameStatus.error && <p className="error">{nameStatus.error}</p>}
          {nameStatus.success && <p className="success">{nameStatus.success}</p>}
          <label>Display name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button disabled={savingName}>{savingName ? 'Saving...' : 'Update name'}</button>
        </form>
      </section>

      <form className="card" onSubmit={handlePasswordSubmit} noValidate>
        <h2>Change password</h2>
        {passwordError && <p className="error">{passwordError}</p>}
        <label>Old password<input name="oldPassword" type="password" value={passwords.oldPassword} onChange={handlePasswordChange} /></label>
        <label>New password<input name="newPassword" type="password" value={passwords.newPassword} onChange={handlePasswordChange} /></label>
        <small>At least 8 characters, including a number. You will be logged out after changing it.</small>
        <label>Confirm new password<input name="confirm" type="password" value={passwords.confirm} onChange={handlePasswordChange} /></label>
        <button disabled={savingPassword}>{savingPassword ? 'Changing...' : 'Change password'}</button>
      </form>
    </>
  );
}
