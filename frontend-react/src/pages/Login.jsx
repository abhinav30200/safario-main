import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { saveAuth, isLoggedIn } from '../utils/api';
import logo from '../assets/logo.png';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      saveAuth(res.data.token, res.data.user);
      setSuccess('Login successful! Redirecting...');
      const redirectTo = res.data.user.role === 'admin' ? '/admin' : '/';
      setTimeout(() => { navigate(redirectTo); window.location.reload(); }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Network error. Is the server running?');
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <Link to="/"><img src={logo} alt="Safario" className="auth-logo" /></Link>
        <h1>Welcome Back</h1>
        <p className="subtitle">Log in to continue planning your adventures</p>

        {error && <div className="error-message" style={{ marginBottom: '18px' }}>{error}</div>}
        {success && <div className="success-msg" style={{ marginBottom: '18px' }}>{success}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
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
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading
              ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><span className="spinner" /> Logging in...</span>
              : 'Log In →'
            }
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/signup">Sign up free</Link>
        </p>
      </div>
    </div>
  );
}
