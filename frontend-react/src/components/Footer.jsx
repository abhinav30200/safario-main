import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <div className="footer-logo">
            <img src={logo} alt="Safario Logo" />
          </div>
          <p>India's smart trip planner built for students — powerful, budget-friendly, and effortless.</p>
          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            {['𝕏', 'in', 'gh', '📧'].map((icon, i) => (
              <div key={i} style={{
                width: '34px', height: '34px',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700,
                color: 'rgba(255,255,255,0.5)',
                transition: 'all 0.2s ease',
                fontFamily: 'monospace',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.14)'; e.currentTarget.style.color = 'white'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}
              >{icon}</div>
            ))}
          </div>
        </div>

        <div className="footer-section">
          <h4>Product</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/plan">Plan a Trip</Link></li>
            <li><Link to="/my-trips">My Trips</Link></li>
            <li><Link to="/community">Community</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Features</h4>
          <ul>
            <li><Link to="/plan">Trip Planner</Link></li>
            <li><Link to="/plan">Budget Calculator</Link></li>
            <li><Link to="/result">Expense Splitter</Link></li>
            <li><Link to="/community">Travel Forum</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Contact</h4>
          <p>Singh@safario.in</p>
          <p>+91-74579-51789</p>
          <p style={{ marginTop: '16px', fontSize: '0.82rem', opacity: 0.4 }}>
            Built for Indian students ❤️
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} Safario. All rights reserved.</p>
      </div>
    </footer>
  );
}
