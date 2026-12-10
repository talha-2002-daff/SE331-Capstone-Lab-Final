import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import { validateName, validatePassword } from '../validation';

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirm: '' };

function validatePasswordForm(passwords) {
  const errors = {};
  if (!passwords.currentPassword) errors.currentPassword = 'Current password is required';
  if (!passwords.newPassword) {
    errors.newPassword = 'New password is required';
  } else {
    const ruleError = validatePassword(passwords.newPassword);
    if (ruleError) errors.newPassword = ruleError;
    else if (passwords.newPassword === passwords.currentPassword) {
      errors.newPassword = 'New password must be different from the current password';
    }
  }
  if (!passwords.confirm) errors.confirm = 'Please confirm your new password';
  else if (passwords.confirm !== passwords.newPassword) errors.confirm = 'New passwords do not match';
  return errors;
}

function passwordErrorField(message) {
  if (/current password/i.test(message)) return 'currentPassword';
  if (/password/i.test(message)) return 'newPassword';
  return 'form';
}

export default function Profile() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [nameSuccess, setNameSuccess] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  function handleAuthFailure(res) {
    if (res.status === 401) {
      setUser(null);
      return true;
    }
    return false;
  }

  async function loadProfile() {
    setLoading(true);
    setLoadError('');
    const res = await apiRequest('/profile');
    setLoading(false);
    if (handleAuthFailure(res)) return;
    if (!res.success) return setLoadError(res.message);
    setProfile(res.data.user);
  }

  useEffect(() => {
    loadProfile();
  }, []);

  function startEditing() {
    setName(profile.name);
    setNameError('');
    setNameSuccess('');
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setNameError('');
  }

  async function handleNameSubmit(e) {
    e.preventDefault();
    const error = validateName(name);
    if (error) return setNameError(error);

    setNameError('');
    setSavingName(true);
    const res = await apiRequest('/profile', 'PUT', { name });
    setSavingName(false);
    if (handleAuthFailure(res)) return;
    if (!res.success) return setNameError(res.message);
    setProfile(res.data.user);
    setUser(res.data.user);
    setEditing(false);
    setNameSuccess(res.message);
  }

  function handlePasswordChange(e) {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
    setPasswordErrors({ ...passwordErrors, [e.target.name]: '', form: '' });
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    const errors = validatePasswordForm(passwords);
    if (Object.keys(errors).length) return setPasswordErrors(errors);

    setPasswordErrors({});
    setSavingPassword(true);
    const res = await apiRequest('/profile/password', 'PUT', {
      currentPassword: passwords.currentPassword,
      newPassword: passwords.newPassword
    });
    setSavingPassword(false);
    if (handleAuthFailure(res)) return;
    if (!res.success) return setPasswordErrors({ [passwordErrorField(res.message)]: res.message });

    setPasswords(EMPTY_PASSWORDS);
    setUser(null);
    navigate('/login', {
      replace: true,
      state: { notice: 'Your password was changed. Please log in again with your new password.' }
    });
  }

  if (loading) return <p className="card">Loading profile...</p>;

  if (loadError) {
    return (
      <section className="card">
        <p className="error">{loadError}</p>
        <button type="button" onClick={loadProfile}>Try again</button>
      </section>
    );
  }

  return (
    <>
      <section className="card">
        <h2>My profile</h2>
        {nameSuccess && <p className="success">{nameSuccess}</p>}
        {editing ? (
          <form onSubmit={handleNameSubmit} noValidate>
            {nameError && <p className="error">{nameError}</p>}
            <label>
              Display name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(nameError)}
                autoComplete="name"
                autoFocus
              />
            </label>
            <div className="button-row">
              <button type="submit" disabled={savingName}>{savingName ? 'Saving...' : 'Save'}</button>
              <button type="button" className="secondary-button" onClick={cancelEditing} disabled={savingName}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-details">
            <p><strong>Name:</strong> {profile.name}</p>
            <p><strong>Email:</strong> {profile.email}</p>
            <p><strong>Role:</strong> {profile.role}</p>
            <button type="button" onClick={startEditing}>Edit name</button>
          </div>
        )}
      </section>

      <form className="card" onSubmit={handlePasswordSubmit} noValidate>
        <h2>Change password</h2>
        {passwordErrors.form && <p className="error">{passwordErrors.form}</p>}
        <PasswordInput
          label="Current password"
          name="currentPassword"
          value={passwords.currentPassword}
          onChange={handlePasswordChange}
          autoComplete="current-password"
          error={passwordErrors.currentPassword}
        />
        <PasswordInput
          label="New password"
          name="newPassword"
          value={passwords.newPassword}
          onChange={handlePasswordChange}
          autoComplete="new-password"
          error={passwordErrors.newPassword}
        />
        <small>At least 8 characters, including a number. You will be logged out after changing it.</small>
        <PasswordInput
          label="Confirm new password"
          name="confirm"
          value={passwords.confirm}
          onChange={handlePasswordChange}
          autoComplete="new-password"
          error={passwordErrors.confirm}
        />
        <button type="submit" disabled={savingPassword}>{savingPassword ? 'Changing...' : 'Change password'}</button>
      </form>
    </>
  );
}
