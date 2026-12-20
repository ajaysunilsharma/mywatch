import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Header from './components/Header';
import Leaderboard from './pages/Leaderboard';
import AddWatch from './pages/AddWatch';
import EditWatch from './pages/EditWatch';
import WatchDetail from './pages/WatchDetail';
import Quiz from './pages/Quiz';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ResetPassword from './pages/ResetPassword';
import SetUsername from './pages/SetUsername';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import api from './utils/api';
import './App.css';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.get('/auth/me');
        setUser(res.data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout failed', error);
    }
    setUser(null);
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div className="loading-screen" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
        <span style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-300)', letterSpacing: '0.06em' }}>
          ApexDial
        </span>
      </div>
    );
  }

  const isPreAuth = user && user.role === 'ROLE_PRE_AUTH';
  const isAdmin = user && user.role === 'ROLE_ADMIN';

  return (
    <Router>
      <ScrollToTop />
      <div className="app">
        {isPreAuth ? (
          <Routes>
            <Route path="/oauth/set-username" element={<SetUsername setUser={setUser} />} />
            <Route path="*" element={<Navigate to="/oauth/set-username" />} />
          </Routes>
        ) : (
          <>
            <Header user={user} onLogout={handleLogout} />
            <main className="main-content">
              <Routes>
                {/* Public browsing — no sign-in required */}
                <Route path="/" element={<Leaderboard user={user} />} />
                <Route path="/watch/:id" element={<WatchDetail user={user} />} />
                <Route path="/quiz" element={<Quiz />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/health" element={<div className="container" style={{ padding: '2rem' }}>OK</div>} />

                {/* Auth routes */}
                <Route path="/login" element={user ? <Navigate to="/" /> : <Login setUser={setUser} />} />
                <Route path="/signup" element={user ? <Navigate to="/" /> : <Signup />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/oauth/set-username" element={<SetUsername setUser={setUser} />} />

                {/* Admin-only routes */}
                <Route path="/add" element={isAdmin ? <AddWatch /> : <Navigate to="/login" />} />
                <Route path="/edit/:id" element={isAdmin ? <EditWatch /> : <Navigate to="/login" />} />

                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </main>
            <footer className="site-footer">
              <div className="container footer-inner">
                <div className="footer-brand">ApexDial</div>
                <p className="footer-note">
                  Community-ranked horology leaderboard. Seed photographs link to their Wikimedia Commons authors and licenses; user-submitted wristshots are displayed under contributor license. Background 3D renders are original unbranded artwork.
                </p>
                <nav className="footer-links" aria-label="Legal">
                  <Link to="/privacy">Privacy</Link>
                  <Link to="/terms">Terms</Link>
                </nav>
              </div>
            </footer>
          </>
        )}
      </div>
    </Router>
  );
}

export default App;
