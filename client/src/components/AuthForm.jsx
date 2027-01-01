import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical Work',
  'AC Repair',
  'Painting',
  'Cleaning',
  'Carpentry',
  'Appliance Installation',
];

export default function AuthForm({ role = 'customer', title, subtitle, onSuccess }) {
  const { login, register, health } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [forgotStep, setForgotStep] = useState(role === 'admin' ? 'reset' : 'request'); // 'request' | 'reset'
  const [resetNotice, setResetNotice] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [adminExists, setAdminExists] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    city: '',
    address: '',
    serviceCategory: 'Plumbing',
    experience: '',
    bio: '',
    adminSetupKey: '',
    resetCode: '',
  });

  useEffect(() => {
    if (role === 'admin' && health.dbConnected) {
      api
        .get('/auth/admin-exists')
        .then((d) => setAdminExists(Boolean(d.exists)))
        .catch(() => setAdminExists(true));
    }
  }, [role, health.dbConnected]);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const openForgot = () => {
    setMode('forgot');
    setForgotStep(role === 'admin' ? 'reset' : 'request');
    setError('');
    setSuccess('');
    setResetNotice('');
    setGeneratedCode('');
    setForm((f) => ({ ...f, password: '', confirmPassword: '', resetCode: '', adminSetupKey: '' }));
  };

  const backToLogin = () => {
    setMode('login');
    setError('');
    setResetNotice('');
    setGeneratedCode('');
    setForm((f) => ({ ...f, confirmPassword: '', resetCode: '', adminSetupKey: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      if (mode === 'forgot') {
        if (forgotStep === 'request') {
          const data = await api.post('/auth/forgot-password', { email: form.email, role });
          setResetNotice(data.message || 'Reset code generated.');
          if (data.resetCode) setGeneratedCode(data.resetCode);
          setForgotStep('reset');
          setSubmitting(false);
          return;
        }

        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match. Please re-enter the same password.');
          setSubmitting(false);
          return;
        }

        const data = await api.post('/auth/reset-password', {
          email: form.email,
          role,
          resetCode: form.resetCode,
          adminSetupKey: form.adminSetupKey,
          newPassword: form.password,
        });
        setSuccess(data.message || 'Password reset successfully! Please sign in.');
        setMode('login');
        setForgotStep(role === 'admin' ? 'reset' : 'request');
        setResetNotice('');
        setGeneratedCode('');
        setForm((f) => ({ ...f, password: '', confirmPassword: '', resetCode: '', adminSetupKey: '' }));
        setSubmitting(false);
        return;
      }

      let loggedUser;
      if (mode === 'login' || role === 'admin') {
        loggedUser = await login(form.email, form.password, role);
      } else {
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match. Please re-enter the same password.');
          setSubmitting(false);
          return;
        }
        const { confirmPassword, resetCode, ...payload } = form;
        loggedUser = await register({
          ...payload,
          role,
        });
      }
      if (onSuccess) onSuccess(loggedUser);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h2>
          {mode === 'forgot'
            ? 'Reset Password'
            : title || `${role.charAt(0).toUpperCase() + role.slice(1)} Portal`}
        </h2>
        <p className="auth-subtitle">
          {mode === 'forgot'
            ? role === 'admin'
              ? 'Enter your Admin email, Admin Setup Key, and a new password.'
              : 'Recover access to your account using a 6-digit verification code.'
            : subtitle ||
              (role === 'admin'
                ? 'Sign in with your authorized Fixora Admin account.'
                : `Sign in or register a real ${role} account. No demo accounts are preloaded.`)}
        </p>

        {role !== 'admin' && mode !== 'forgot' && (
          <div className="tabs" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
                setSuccess('');
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
                setSuccess('');
              }}
            >
              Create Account
            </button>
          </div>
        )}

        {mode === 'forgot' && resetNotice && (
          <div className="alert success" style={{ marginBottom: 12 }}>
            <div>{resetNotice}</div>
            {generatedCode && (
              <div style={{ marginTop: 6, fontSize: 13 }}>
                Your reset code (demo mode — email service not configured):{' '}
                <strong style={{ letterSpacing: 2, fontSize: 15 }}>{generatedCode}</strong>
              </div>
            )}
          </div>
        )}

        {role === 'admin' && mode === 'register' && !adminExists && (
          <div className="alert success">
            No admin account exists yet. You can create the first Fixora Admin account now.
          </div>
        )}

        {success && <div className="alert success">{success}</div>}
        {error && <div className="alert error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                className="input"
                name="fullName"
                value={form.fullName}
                onChange={update}
                placeholder="Enter your full name"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              className="input"
              type="email"
              name="email"
              value={form.email}
              onChange={update}
              placeholder="name@example.com"
              required
              disabled={mode === 'forgot' && forgotStep === 'reset' && role !== 'admin'}
            />
          </div>

          {mode === 'forgot' && forgotStep === 'reset' && role !== 'admin' && (
            <div className="form-group">
              <label>6-Digit Reset Code</label>
              <input
                className="input"
                name="resetCode"
                value={form.resetCode}
                onChange={update}
                placeholder="Enter 6-digit code"
                maxLength={6}
                required
              />
            </div>
          )}

          {mode === 'forgot' && role === 'admin' && (
            <div className="form-group">
              <label>Admin Setup Key</label>
              <input
                className="input"
                type="password"
                name="adminSetupKey"
                value={form.adminSetupKey}
                onChange={update}
                placeholder="Enter your private Admin Setup Key"
                required
              />
            </div>
          )}

          {(mode !== 'forgot' || forgotStep === 'reset') && (
            <div className="form-group">
              <label>{mode === 'forgot' ? 'New Password' : 'Password'}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={update}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
              {mode === 'login' && (
                <div style={{ textAlign: 'right', marginTop: 6 }}>
                  <button
                    type="button"
                    onClick={openForgot}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary, #2563eb)',
                      fontSize: 12.5,
                      fontWeight: 500,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </div>
          )}

          {(mode === 'register' || (mode === 'forgot' && forgotStep === 'reset')) && (
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                className="input"
                type={showPass ? 'text' : 'password'}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={update}
                placeholder="Re-enter your password"
                minLength={6}
                required
              />
            </div>
          )}

          {mode === 'register' && (
            <>
              <div className="form-grid">
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    className="input"
                    name="phone"
                    value={form.phone}
                    onChange={update}
                    placeholder="0300-0000000"
                  />
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input
                    className="input"
                    name="city"
                    value={form.city}
                    onChange={update}
                    placeholder="Lahore, Karachi, Islamabad..."
                  />
                </div>
              </div>

              {role !== 'admin' && (
                <div className="form-group">
                  <label>Address</label>
                  <input
                    className="input"
                    name="address"
                    value={form.address}
                    onChange={update}
                    placeholder="Street / Sector / Area"
                  />
                </div>
              )}

              {role === 'provider' && (
                <>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Primary Service Category</label>
                      <select
                        className="select"
                        name="serviceCategory"
                        value={form.serviceCategory}
                        onChange={update}
                      >
                        {SERVICE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Experience (Years)</label>
                      <input
                        className="input"
                        type="number"
                        min="0"
                        name="experience"
                        value={form.experience}
                        onChange={update}
                        placeholder="e.g. 3"
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Short Bio</label>
                    <textarea
                      className="textarea"
                      name="bio"
                      value={form.bio}
                      onChange={update}
                      placeholder="Describe your skills and service area..."
                    />
                  </div>
                </>
              )}

              {role === 'admin' && adminExists && (
                <div className="form-group">
                  <label>Admin Setup Key</label>
                  <input
                    className="input"
                    type="password"
                    name="adminSetupKey"
                    value={form.adminSetupKey}
                    onChange={update}
                    placeholder="Required to add another admin account"
                    required
                  />
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            className="btn"
            style={{ width: '100%', marginTop: 6 }}
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'forgot'
                ? forgotStep === 'request'
                  ? 'Send Reset Code'
                  : role === 'admin'
                    ? 'Reset Admin Password'
                    : 'Reset Password'
                : mode === 'login'
                  ? 'Sign In'
                  : `Register as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
          </button>

          {mode === 'forgot' && (
            <div style={{ textAlign: 'center', marginTop: 12 }}>
              <button
                type="button"
                onClick={backToLogin}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-light, #64748b)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ← Back to Login
              </button>
            </div>
          )}

          <p
            style={{
              marginTop: 14,
              fontSize: 12,
              textAlign: 'center',
              color: 'var(--text-light)',
            }}
          >
            Protected with bcrypt password hashing &amp; JWT session security.
          </p>
        </form>
      </div>
    </div>
  );
}
