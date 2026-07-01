import React from 'react';
import { Link } from 'react-router-dom';
import bgVideo from '../assets/bgvid.mp4';

export default function Home() {
  return (
    <div>
      {/* ========== HERO ========== */}
      <section id="home" className="hero">
        <video autoPlay muted loop playsInline className="hero-video">
          <source src={bgVideo} type="video/mp4" />
        </video>
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-badge">✈️ &nbsp;India's #1 Student Trip Planner</div>

          <h1 className="hero-title">
            Travel Smart,<br />
            <span className="accent-text">Travel Safario</span>
          </h1>

          <p className="hero-subtitle">
            Plan amazing group trips, get personalized itineraries tailored to your exact budget, and explore India like never before.
          </p>

          <div className="hero-cta">
            <Link to="/plan" className="btn btn-primary btn-large">
              Start Planning <span className="btn-icon">→</span>
            </Link>
            <a href="#features" className="btn btn-secondary btn-large">
              See How It Works
            </a>
          </div>

          <div className="quick-stats">
            {[
              { number: '1,000+', label: 'Destinations' },
              { number: '₹500+', label: 'Budget Options' },
              { number: '1–30', label: 'Days Flexible' },
            ].map((s, i) => (
              <div className="stat" key={i}>
                <div className="stat-number">{s.number}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FEATURES ========== */}
      <section id="features" className="features">
        <div className="section-header">
          <div className="section-tag">Why Safario</div>
          <h2>Everything You Need for the Perfect Trip</h2>
          <p>Built for students, priced for students — powerful tools without the complexity</p>
        </div>

        <div className="features-grid">
          {[
            { icon: '💰', title: 'Budget Friendly', desc: 'Plans tailored to your exact budget. From ₹500 hostels to premium stays, every rupee is accounted for.' },
            { icon: '📍', title: 'Smart Routing', desc: 'Day-wise itineraries with real Indian destinations, realistic timings, and transport suggestions.' },
            { icon: '👥', title: 'Group Planning', desc: 'Organize trips for your whole squad. Auto-calculate costs and share plans in seconds.' },
            { icon: '🚍', title: 'Local Transport', desc: 'Real transport options with actual costs — Auto, Bus, Cab — integrated into your itinerary.' },
            { icon: '🏨', title: 'Stay Recommendations', desc: 'Smart accommodation suggestions based on budget. Hostels, budget hotels, or premium stays.' },
            { icon: '⚡', title: 'Instant Itineraries', desc: 'Get your complete trip plan in seconds. No waiting, no complicated forms — just pure simplicity.' },
          ].map((f, i) => (
            <div className="feature-card" key={i}>
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ========== DESTINATIONS ========== */}
      <section id="destinations" className="destinations">
        <div className="section-header">
          <div className="section-tag">Explore India</div>
          <h2>Popular Destinations</h2>
          <p>Handpicked places with ready-made itineraries waiting for you</p>
        </div>

        <div className="destinations-grid">
          {[
            { name: 'Goa', emoji: '🏖️', desc: 'Beaches, water sports & vibrant nightlife', img: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?q=80&w=800' },
            { name: 'Manali', emoji: '⛰️', desc: 'Mountains, adventure & scenic valleys', img: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=800' },
            { name: 'Pondicherry', emoji: '🌊', desc: 'Colonial charm & spiritual peace', img: 'https://images.unsplash.com/photo-1590050752117-238cb0612b1b?q=80&w=800' },
            { name: 'Jaipur', emoji: '👑', desc: 'Pink city, palaces & royal markets', img: 'https://images.unsplash.com/photo-1477587458883-47135fb1a0f2?q=80&w=800' },
          ].map((d, i) => (
            <div
              key={i}
              className="destination-card"
              style={{ backgroundImage: `url('${d.img}')`, backgroundSize: 'cover', backgroundPosition: 'center' }}
            >
              <div className="destination-overlay" />
              <div className="destination-content">
                <h3>{d.emoji} {d.name}</h3>
                <p>{d.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========== CTA ========== */}
      <section className="cta">
        <div className="cta-content">
          <div className="section-tag">Ready?</div>
          <h2>Plan Your Next Adventure Today</h2>
          <p>Create a personalized itinerary in seconds — completely free for students</p>
          <Link to="/plan" className="btn btn-primary btn-large">
            Generate My Itinerary →
          </Link>
        </div>
      </section>
    </div>
  );
}
