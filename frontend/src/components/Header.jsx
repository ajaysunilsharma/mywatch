import { Link } from 'react-router-dom';
import SearchBar from './SearchBar';
import './Header.css';

function Header({ user, onLogout }) {
  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <Link to="/" className="logo" aria-label="ApexDial Home">
            <span className="logo-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="28" height="28">
                <circle cx="16" cy="16" r="14" fill="#1E0710" stroke="#DFBF88" strokeWidth="1.6" />
                <polygon points="16,5 19,16 16,13 13,16" fill="#F0D9B0" />
                <line x1="16" y1="16" x2="23" y2="11" stroke="#DFBF88" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="16" cy="16" r="2" fill="#9E2145" stroke="#F0D9B0" strokeWidth="0.9" />
              </svg>
            </span>
            <span className="logo-text">
              Apex<span>Dial</span>
            </span>
          </Link>

          <div className="header-search">
            <SearchBar />
          </div>

          <nav className="nav">
            <Link to="/" className="nav-link">Leaderboard</Link>
            {user && user.role === 'ROLE_ADMIN' && (
              <Link to="/add" className="nav-link nav-admin">+ Add Watch</Link>
            )}
            {user ? (
              <div className="nav-user">
                <span className="user-pill">{user.username}</span>
                <button onClick={onLogout} className="btn-outline nav-btn">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="nav-user">
                <Link to="/login" className="btn-outline nav-btn">Sign in</Link>
                <Link to="/signup" className="btn-primary nav-btn">Join</Link>
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}

export default Header;
