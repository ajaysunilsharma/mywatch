import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import api from '../utils/api';
import crownBgImg from '../assets/crown-detail-3d.jpg';

const API_URL = import.meta.env.VITE_API_URL || '';
const GOOGLE_AUTH_ENABLED = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true';

function Login() {
  const location = useLocation();
  const hasOAuthError = new URLSearchParams(location.search).has('error');
  const [username, setUsername] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    hasOAuthError ? 'Google sign-in could not be completed. Please try again or sign in with email.' : ''
  );
  const [message, setMessage] = useState('');
  const [isResetMode, setIsResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleOAuthLogin = (provider) => {
    window.location.href = `${API_URL}/oauth2/authorization/${provider}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/login', { username, password });
      window.location.href = '/';
    } catch {
      setError('Incorrect email, username, or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email: username });
      setMessage('A reset link has been sent to your registered email address.');
    } catch {
      setError('Request failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg" style={{ backgroundImage: `url(${crownBgImg})` }} aria-hidden="true" />
      <div className="auth-scrim" aria-hidden="true" />

      <div className="auth-card">
        <h2>{isResetMode ? 'Reset Password' : 'Welcome back'}</h2>
        <p className="auth-subtitle">
          {isResetMode
            ? 'Enter your email or username and we will send a recovery link.'
            : 'Sign in to upvote icons, write reviews, and share wristshots.'}
        </p>

        {message && <div className="success-message">{message}</div>}
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={isResetMode ? handleResetSubmit : handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-username">Email or username</label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              readOnly={!!location.state?.email}
            />
          </div>

          {!isResetMode && (
            <>
              <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ paddingRight: '2.6rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      color: 'var(--text-muted)',
                      padding: 0,
                      display: 'flex',
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>

              <div style={{ textAlign: 'right', marginBottom: '1.15rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsResetMode(true);
                    setError('');
                    setMessage('');
                  }}
                  style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.82rem', textDecoration: 'underline' }}
                >
                  Forgot password?
                </button>
              </div>
            </>
          )}

          <button type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%' }}>
            {submitting ? 'Please wait…' : isResetMode ? 'Send Reset Link' : 'Sign In'}
          </button>
        </form>

        {!isResetMode ? (
          GOOGLE_AUTH_ENABLED && (
            <>
              <div className="auth-divider">or</div>
              <button
                type="button"
                onClick={() => handleOAuthLogin('google')}
                className="btn-outline"
                style={{ width: '100%' }}
              >
                Continue with Google
              </button>
            </>
          )
        ) : (
          <p className="auth-footer-text">
            <button
              type="button"
              onClick={() => {
                setIsResetMode(false);
                setError('');
                setMessage('');
              }}
              style={{ background: 'none', color: 'var(--gold-300)', textDecoration: 'underline', fontSize: '0.88rem' }}
            >
              Back to Sign In
            </button>
          </p>
        )}

        <p className="auth-footer-text">
          New to ApexDial? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
