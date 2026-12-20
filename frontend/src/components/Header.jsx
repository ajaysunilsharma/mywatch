import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import SearchBar from './SearchBar';
import './Header.css';

function Header({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const closeMenu = () => setMenuOpen(false);

  const handleAddWatchClick = () => {
    closeMenu();
    if (location.pathname === '/') {
      window.dispatchEvent(new CustomEvent('apexdial:quick-add'));
    } else {
      navigate('/?add=1');
    }
  };

  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <Link to="/" className="logo" aria-label="ApexDial Home" onClick={closeMenu}>
            <span className="logo-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="28" height="28">
                <circle cx="16" cy="16" r="14" fill="#6E142D" stroke="#B89152" strokeWidth="1.6" />
                <polygon points="16,5 19,16 16,13 13,16" fill="#FAF8F5" />
                <line x1="16" y1="16" x2="23" y2="11" stroke="#E8C98F" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="16" cy="16" r="2" fill="#E8C98F" />
              </svg>
            </span>
            <span className="logo-text">
              Apex<span>Dial</span>
            </span>
          </Link>

          <div className="header-search">
            <SearchBar />
          </div>

          <nav className="nav desktop-nav">
            <Link to="/" className="nav-link">Leaderboard</Link>
            <Link to="/quiz" className="nav-link">Quiz</Link>
            <button type="button" onClick={handleAddWatchClick} className="nav-add-btn">
              + Add Watch
            </button>
            {user?.role === 'ROLE_ADMIN' && (
              <Link to="/add" className="nav-link nav-admin">Admin</Link>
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

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        {menuOpen && (
          <div className="mobile-drawer">
            <div className="mobile-search">
              <SearchBar />
            </div>
            <div className="mobile-links">
              <Link to="/" onClick={closeMenu} className="mobile-link">Leaderboard</Link>
              <Link to="/quiz" onClick={closeMenu} className="mobile-link">5-Question Quiz</Link>
              <button type="button" onClick={handleAddWatchClick} className="mobile-link mobile-add-link">
                + Add My Watch
              </button>
              {user?.role === 'ROLE_ADMIN' && (
                <Link to="/add" onClick={closeMenu} className="mobile-link">Admin Add Watch</Link>
              )}
              {user ? (
                <div className="mobile-auth-row">
                  <span className="user-pill">{user.username}</span>
                  <button
                    onClick={() => {
                      closeMenu();
                      onLogout();
                    }}
                    className="btn-outline"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="mobile-auth-row">
                  <Link to="/login" onClick={closeMenu} className="btn-outline" style={{ flex: 1 }}>
                    Sign in
                  </Link>
                  <Link to="/signup" onClick={closeMenu} className="btn-primary" style={{ flex: 1 }}>
                    Join
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
