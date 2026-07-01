import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { saveAuth, isLoggedIn } from '../utils/api';
import logo from '../assets/logo.png';

export default function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  React.useEffect(() => {
    if (isLoggedIn()) navigate('/');
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name, email, password });
      saveAuth(res.data.token, res.data.user);
      setSuccess('Account created! Redirecting...');
      setTimeout(() => { navigate('/'); window.location.reload(); }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Network error. Is the server running?');
      setLoading(false);
    }
  };

  const pwStrength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
  const strengthColors = ['', '#E8622A', '#F59E0B', '#22C55E'];
  const strengthLabels = ['', 'Weak', 'Good', 'Strong'];

  return (
    <div className="auth-container">
      <div className="auth-card">
        <Link to="/"><img src={logo} alt="Safario" className="auth-logo" /></Link>
        <h1>Create Account</h1>
        <p className="subtitle">Join Safario and start your travel journey today</p>

        {error && <div className="error-message" style={{ marginBottom: '18px' }}>{error}</div>}
        {success && <div className="success-msg" style={{ marginBottom: '18px' }}>{success}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              placeholder="Rahul Kumar"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                style={{ paddingRight: '50px' }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute', right: '14px', top: '50%',
                  transform: 'translateY(-50%)', background: 'none',
                  border: 'none', cursor: 'pointer', color: '#ADADBE',
                  fontSize: '1rem', padding: 0, lineHeight: 1
                }}
              >
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>
            {password.length > 0 && (
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ flex: 1, height: '3px', background: '#E2E2E6', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${(pwStrength / 3) * 100}%`,
                    height: '100%',
                    background: strengthColors[pwStrength],
                    borderRadius: '3px',
                    transition: 'all 0.3s ease'
                  }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: strengthColors[pwStrength], fontWeight: 700, minWidth: '40px' }}>
                  {strengthLabels[pwStrength]}
                </span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              style={{
                borderColor: confirmPassword && password !== confirmPassword ? 'rgba(232,98,42,0.5)' : undefined,
              }}
            />
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading
              ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><span className="spinner" /> Creating Account...</span>
              : 'Create Account →'
            }
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
