import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import api from '../utils/api';
import crownBgImg from '../assets/crown-detail-3d.jpg';

const API_URL = import.meta.env.VITE_API_URL || '';
const GOOGLE_AUTH_ENABLED = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true';

function Signup() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleOAuthLogin = (provider) => {
    window.location.href = `${API_URL}/oauth2/authorization/${provider}`;
  };

  const isPasswordStrong = (pwd) =>
    pwd.length >= 15 || (pwd.length >= 8 && /[a-z]/.test(pwd) && /[0-9]/.test(pwd));

  const isEmailValid = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setError('');

    const errors = {};
    if (!isEmailValid(email)) errors.email = 'Please enter a valid email address.';
    if (username.length < 3 || username.length > 20) errors.username = 'Username must be between 3 and 20 characters.';
    if (!isPasswordStrong(password)) {
      errors.password = 'Use 15+ characters, or 8+ characters with a letter and a number.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/user/signup', { email, username, password });
      navigate('/login', { state: { email } });
    } catch (err) {
      const data = err.response?.data;
      if (data?.field) setFieldErrors({ [data.field]: data.error });
      else setError(data?.error || 'Signup failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg" style={{ backgroundImage: `url(${crownBgImg})` }} aria-hidden="true" />
      <div className="auth-scrim" aria-hidden="true" />

      <div className="auth-card">
        <h2>Join ApexDial</h2>
        <p className="auth-subtitle">
          Help rank the greatest watches ever made and share your reviews.
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="signup-email">Email</label>
            <input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {fieldErrors.email && <div className="error-message" style={{ marginTop: '0.35rem', padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}>{fieldErrors.email}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="signup-username">Username</label>
            <input id="signup-username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
            {fieldErrors.username && <div className="error-message" style={{ marginTop: '0.35rem', padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}>{fieldErrors.username}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="signup-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="signup-password"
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
            {fieldErrors.password && <div className="error-message" style={{ marginTop: '0.35rem', padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}>{fieldErrors.password}</div>}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%' }}>
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        {GOOGLE_AUTH_ENABLED && (
          <>
            <div className="auth-divider">or</div>
            <button
              type="button"
              onClick={() => handleOAuthLogin('google')}
              className="btn-outline"
              style={{ width: '100%' }}
            >
              Sign up with Google
            </button>
          </>
        )}

        <p className="auth-footer-text">
          Already a member? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
