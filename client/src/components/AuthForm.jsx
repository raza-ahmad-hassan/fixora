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
  const [mode, setMode] = useState('login');
  const [adminExists, setAdminExists] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await login(form.email, form.password, role);
      } else {
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match. Please re-enter the same password.');
          setSubmitting(false);
          return;
        }
        const { confirmPassword, ...payload } = form;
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
        <h2>{title || `${role.charAt(0).toUpperCase() + role.slice(1)} Portal`}</h2>
        <p className="auth-subtitle">
          {subtitle ||
            `Sign in or register a real ${role} account. No demo accounts are preloaded.`}
        </p>

        <div className="tabs" style={{ marginBottom: 18 }}>
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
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
            }}
          >
            Create Account
          </button>
        </div>

        {!health.dbConnected && (
          <div className="alert info">
            MongoDB is not connected yet. Set <code>MONGODB_URI</code> in{' '}
            <code>server/.env</code> (MongoDB Atlas or local MongoDB) to enable sign-in and
            account registration.
          </div>
        )}

        {role === 'admin' && mode === 'register' && !adminExists && (
          <div className="alert success">
            No admin account exists yet. You can create the first Fixora Admin account now.
          </div>
        )}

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
            />
          </div>

          <div className="form-group">
            <label>Password</label>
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
          </div>

          {mode === 'register' && (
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
              : mode === 'login'
                ? 'Sign In'
                : `Register as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
          </button>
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
