import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api, { isLoggedIn } from '../utils/api';

export default function PlanTrip() {
  const navigate = useNavigate();

  const [destination, setDestination] = useState('');
  const [members, setMembers] = useState('');
  const [days, setDays] = useState('');
  const [budgetPerPerson, setBudgetPerPerson] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [calcBudget, setCalcBudget] = useState('5000');
  const [calcPeople, setCalcPeople] = useState('4');
  const [calcDays, setCalcDays] = useState('3');
  const [calcResults, setCalcResults] = useState({ total: 0, perDay: 0, perPersonPerDay: 0 });

  useEffect(() => {
    const budget = parseFloat(calcBudget) || 0;
    const people = parseFloat(calcPeople) || 0;
    const daysVal = parseFloat(calcDays) || 0;
    setCalcResults({
      total: budget * people,
      perDay: daysVal > 0 ? Math.round((budget * people) / daysVal) : 0,
      perPersonPerDay: daysVal > 0 ? Math.round(budget / daysVal) : 0,
    });
  }, [calcBudget, calcPeople, calcDays]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isLoggedIn()) {
      alert('Please login first to start planning your trip.');
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/trip/create', {
        destination,
        members: parseInt(members),
        days: parseInt(days),
        budgetPerPerson: parseInt(budgetPerPerson),
      });
      if (res.data && res.data.success) {
        localStorage.setItem('currentTrip', JSON.stringify(res.data.data));
        navigate('/result');
      } else {
        setError(res.data.message || 'Failed to create trip');
        setLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error generating trip. Please try again.');
      setLoading(false);
    }
  };

  const getBudgetInfo = (budget) => {
    const b = parseInt(budget);
    if (!b) return null;
    if (b < 1500) return { label: 'Budget Traveler', icon: '🏚️', color: '#166534', bg: '#F0FDF4', border: '#86EFAC', desc: 'Hostel stays & local street food' };
    if (b <= 3000) return { label: 'Comfort Explorer', icon: '🏨', color: '#1E40AF', bg: '#EFF6FF', border: '#93C5FD', desc: 'Budget hotels & mid-range dining' };
    return { label: 'Luxury Voyager', icon: '⭐', color: '#92400E', bg: '#FFFBEB', border: '#FCD34D', desc: 'Premium stays & fine dining' };
  };

  const budgetInfo = getBudgetInfo(budgetPerPerson);

  return (
    <div>
      <div className="plan-container">
        <div className="plan-wrapper">
          <div className="plan-header">
            <div className="section-tag">✈️ Trip Planner</div>
            <h1>Plan Your Trip</h1>
            <p>Fill in details below to get a personalized itinerary in seconds</p>
          </div>

          {error && <div className="error-message" style={{ marginBottom: '22px' }}>{error}</div>}

          {loading ? (
            <div className="loading-message">
              <div className="loader" />
              <h3 style={{ color: 'var(--text-primary)', marginBottom: '10px' }}>Crafting Your Itinerary</h3>
              <p style={{ color: 'var(--text-muted)' }}>Optimizing routes and finding best stays...</p>
            </div>
          ) : (
            <form className="trip-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Destination</label>
                <input
                  type="text"
                  list="dest-list"
                  placeholder="Search or type a destination..."
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  required
                  autoComplete="off"
                />
                <datalist id="dest-list">
                  {['Goa 🏖️', 'Manali ⛰️', 'Pondicherry 🌊', 'Jaipur 👑', 'Rishikesh 🧘', 'Mumbai 🏙️', 'Shimla ❄️', 'Kerala 🌴', 'Darjeeling 🍵', 'Mysore 🏰'].map(d => (
                    <option key={d} value={d.split(' ')[0]}>{d}</option>
                  ))}
                </datalist>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                <div className="form-group">
                  <label>Group Members</label>
                  <input
                    type="number"
                    min="1" max="100"
                    placeholder="e.g. 4"
                    value={members}
                    onChange={(e) => setMembers(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Number of Days</label>
                  <input
                    type="number"
                    min="1" max="30"
                    placeholder="e.g. 3"
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Budget per Person (₹)</label>
                <input
                  type="number"
                  min="500"
                  placeholder="e.g. 5000"
                  value={budgetPerPerson}
                  onChange={(e) => setBudgetPerPerson(e.target.value)}
                  required
                />
                {budgetInfo && (
                  <div style={{
                    marginTop: '10px',
                    padding: '12px 16px',
                    background: budgetInfo.bg,
                    border: `1px solid ${budgetInfo.border}`,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}>
                    <span style={{ fontSize: '1.5rem' }}>{budgetInfo.icon}</span>
                    <div>
                      <div style={{ color: budgetInfo.color, fontWeight: 800, fontSize: '0.9rem' }}>{budgetInfo.label}</div>
                      <div style={{ color: budgetInfo.color, opacity: 0.75, fontSize: '0.82rem', marginTop: '1px' }}>{budgetInfo.desc}</div>
                    </div>
                  </div>
                )}
                <div className="budget-info">
                  <p><strong>Budget Guide</strong></p>
                  <p>🏚️ Below ₹1,500 → Hostel stays</p>
                  <p>🏨 ₹1,500–₹3,000 → Budget hotels</p>
                  <p>⭐ Above ₹3,000 → Premium stays</p>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary btn-large"
                  disabled={!destination || !members || !days || !budgetPerPerson}
                  style={{ justifyContent: 'center' }}
                >
                  Generate Itinerary →
                </button>
                <Link to="/" className="btn btn-secondary btn-large" style={{ justifyContent: 'center' }}>
                  ← Go Back
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Budget Calculator */}
      <section className="calculator-section">
        <div className="calculator-wrapper">
          <div className="section-tag" style={{ display: 'block', textAlign: 'center', marginBottom: '12px' }}>Calculator</div>
          <h2 style={{ textAlign: 'center', marginBottom: '8px' }}>Quick Budget Calculator</h2>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '32px' }}>
            Estimate your group trip cost before planning
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '14px', marginBottom: '24px' }}>
            <div className="calc-input-group">
              <label>Budget / Person (₹)</label>
              <input type="number" value={calcBudget} onChange={(e) => setCalcBudget(e.target.value)} placeholder="5000" min="500" />
            </div>
            <div className="calc-input-group">
              <label>People</label>
              <input type="number" value={calcPeople} onChange={(e) => setCalcPeople(e.target.value)} placeholder="4" min="1" />
            </div>
            <div className="calc-input-group">
              <label>Days</label>
              <input type="number" value={calcDays} onChange={(e) => setCalcDays(e.target.value)} placeholder="3" min="1" />
            </div>
          </div>

          <div className="calculator-results">
            <div className="result-item">
              <span className="label">Total Budget</span>
              <span className="value">₹{calcResults.total.toLocaleString('en-IN')}</span>
            </div>
            <div className="result-item">
              <span className="label">Per Day (Group)</span>
              <span className="value">₹{calcResults.perDay.toLocaleString('en-IN')}</span>
            </div>
            <div className="result-item">
              <span className="label">Per Person / Day</span>
              <span className="value">₹{calcResults.perPersonPerDay.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
