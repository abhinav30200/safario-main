import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isLoggedIn, getUser, isAdmin, logout } from '../utils/api';
import logo from '../assets/logo.png';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const logged = isLoggedIn();
  const user = getUser();
  const isAdm = isAdmin();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="navbar-container">
        <Link to="/" className="logo">
          <img src={logo} alt="Safario Logo" />
        </Link>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span className="bar" style={menuOpen ? { transform: 'rotate(45deg) translate(5px, 5px)' } : {}} />
          <span className="bar" style={menuOpen ? { opacity: 0 } : {}} />
          <span className="bar" style={menuOpen ? { transform: 'rotate(-45deg) translate(5px, -5px)' } : {}} />
        </button>

        <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
          {logged && user && (
            <span className="nav-link auth-greet" style={{ cursor: 'default' }}>
              Hi, {user.name.split(' ')[0]}
            </span>
          )}

          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Home</Link>
          <Link to="/community" className={`nav-link ${location.pathname === '/community' ? 'active' : ''}`}>Community</Link>

          {logged && (
            <Link to="/my-trips" className={`nav-link ${location.pathname === '/my-trips' ? 'active' : ''}`}>My Trips</Link>
          )}

          {logged && isAdm && (
            <Link to="/admin" className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}>Admin</Link>
          )}

          {logged ? (
            <button
              className="nav-link"
              onClick={() => logout()}
              style={{
                border: '1px solid #FAC4B4',
                borderRadius: '8px',
                background: 'linear-gradient(to bottom, #FFF0EE, #FFE5E0)',
                color: '#C44E1C',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontWeight: 600,
                fontSize: '0.9rem',
                boxShadow: '0 1px 0 rgba(255,255,255,0.9), 0 2px 0 #FAC4B4, 0 2px 4px rgba(0,0,0,0.06)',
              }}
            >
              Logout
            </button>
          ) : (
            <>
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/signup" className="nav-link nav-cta">Sign Up</Link>
            </>
          )}

          <Link to="/plan" className="nav-link nav-cta">Plan Trip ✈️</Link>
        </div>
      </div>
    </nav>
  );
}
