import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { isLoggedIn } from '../utils/api';

function getBudgetClass(budgetPerPerson) {
  if (!budgetPerPerson) return 'budget';
  if (budgetPerPerson < 1500) return 'budget';
  if (budgetPerPerson <= 3000) return 'comfort';
  return 'luxury';
}

function getBudgetLabel(budgetPerPerson) {
  if (!budgetPerPerson) return '🏚️ Budget Traveler';
  if (budgetPerPerson < 1500) return '🏚️ Budget Traveler';
  if (budgetPerPerson <= 3000) return '🏨 Comfort Explorer';
  return '⭐ Luxury Voyager';
}

const destEmojis = {
  goa: '🏖️', manali: '⛰️', pondicherry: '🌊', jaipur: '👑',
  rishikesh: '🧘', mumbai: '🏙️', shimla: '❄️', kerala: '🌴',
};

function getDestEmoji(dest = '') {
  const key = dest.toLowerCase();
  return destEmojis[key] || '📍';
}

export default function MyTrips() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    if (!isLoggedIn()) { navigate('/login'); return; }
    api.get('/trip/my')
      .then(res => { if (res.data?.success) setTrips(res.data.data); else setError('Failed to fetch trips'); })
      .catch(() => setError('Failed to load trips. Please try again.'))
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this trip permanently?')) return;
    setDeleting(id);
    try {
      const res = await api.delete(`/trip/${id}`);
      if (res.data?.success) setTrips(trips.filter(t => t._id !== id));
    } catch { alert('Error deleting trip'); }
    finally { setDeleting(null); }
  };

  const viewTrip = (trip) => {
    localStorage.setItem('currentTrip', JSON.stringify(trip));
    navigate('/result');
  };

  return (
    <section className="my-trips-container">
      <div className="bg-orb bg-orb-1" style={{ opacity: 0.08 }} />

      <div className="my-trips-header">
        <div className="section-tag">✈️ My Journeys</div>
        <h1>My Trips</h1>
        <p>All your planned adventures in one place</p>
      </div>

      {error && <div className="error-message" style={{ maxWidth: '500px', margin: '0 auto 32px' }}>{error}</div>}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div className="loader" style={{ margin: '0 auto 20px' }} />
          <p style={{ color: 'var(--text-muted)' }}>Loading your trips...</p>
        </div>
      ) : trips.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">✈️</span>
          <h3>No trips yet!</h3>
          <p>You haven't planned any trips yet. Start your first adventure today!</p>
          <Link to="/plan" className="btn btn-primary">Plan Your First Trip ✨</Link>
        </div>
      ) : (
        <>
          <div style={{ textAlign: 'center', margin: '-20px 0 40px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            {trips.length} trip{trips.length !== 1 ? 's' : ''} planned
          </div>
          <div className="trips-grid">
            {trips.map((trip, i) => (
              <div
                className="trip-card"
                key={trip._id}
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <div className="trip-card-icon">{getDestEmoji(trip.destination)}</div>
                <div className="trip-card-destination">{trip.destination}</div>

                <div className="trip-card-meta">
                  <div className="trip-card-tag">👥 {trip.members} members</div>
                  <div className="trip-card-tag">📅 {trip.days} days</div>
                  <div className="trip-card-tag">💰 ₹{trip.budgetPerPerson?.toLocaleString('en-IN')}/person</div>
                </div>

                <div className={`trip-card-budget ${getBudgetClass(trip.budgetPerPerson)}`}>
                  {getBudgetLabel(trip.budgetPerPerson)}
                </div>

                <div style={{ marginBottom: '20px', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Total Budget</span><br />
                  <span style={{
                    fontSize: '1.4rem', fontWeight: 900,
                    background: 'linear-gradient(135deg, #FF6B35, #FFB703)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}>
                    ₹{trip.totalBudget?.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="trip-card-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => viewTrip(trip)}
                    style={{ flex: 1, justifyContent: 'center' }}
                  >
                    View Trip →
                  </button>
                  <button
                    className="btn-danger btn-sm"
                    onClick={() => handleDelete(trip._id)}
                    disabled={deleting === trip._id}
                    style={{ padding: '10px 16px', borderRadius: '30px' }}
                  >
                    {deleting === trip._id ? '...' : '🗑️'}
                  </button>
                </div>

                <div style={{ marginTop: '16px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Created {new Date(trip.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
