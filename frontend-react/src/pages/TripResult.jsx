import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import api, { isLoggedIn, getUser } from '../utils/api';

export default function TripResult() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tripId = searchParams.get('id');

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Tab State
  const [activeTab, setActiveTab] = useState('itinerary');

  // Weather State
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Expenses Tab State
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmt, setExpenseAmt] = useState('');

  // Load Trip Data
  const loadTrip = async () => {
    try {
      if (tripId) {
        const res = await api.get(`/trip/${tripId}`);
        if (res.data && res.data.success) {
          setTrip(res.data.data);
          localStorage.setItem('currentTrip', JSON.stringify(res.data.data));
        } else {
          setError('Trip not found.');
        }
      } else {
        const tripData = localStorage.getItem('currentTrip');
        if (tripData) {
          setTrip(JSON.parse(tripData));
        } else {
          setError('No trip details found. Please plan a trip first.');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading trip details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrip();
  }, [tripId]);

  // Load Weather
  useEffect(() => {
    if (!trip) return;
    const fetchWeather = async () => {
      setWeatherLoading(true);
      try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trip.destination)}&count=1&language=en&format=json`;
        const geoRes = await fetch(geoUrl);
        const geoData = await geoRes.json();
        if (geoData.results && geoData.results.length > 0) {
          const lat = geoData.results[0].latitude;
          const lon = geoData.results[0].longitude;
          const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto&forecast_days=3`;
          const weatherRes = await fetch(weatherUrl);
          const weatherData = await weatherRes.json();
          setWeather({
            temp: weatherData.current_weather.temperature,
            code: weatherData.current_weather.weathercode,
            forecast: weatherData.daily.time.map((date, i) => ({
              date,
              max: weatherData.daily.temperature_2m_max[i],
              min: weatherData.daily.temperature_2m_min[i],
              code: weatherData.daily.weathercode[i]
            }))
          });
        }
      } catch (err) {
        console.error('Weather error:', err);
      } finally {
        setWeatherLoading(false);
      }
    };
    fetchWeather();
  }, [trip]);

  // Fetch Expenses & Balances
  const loadExpensesData = async () => {
    if (!trip || !trip._id || !isLoggedIn()) return;
    try {
      const expRes = await api.get(`/expenses/${trip._id}`);
      setExpenses(expRes.data.data);

      const balRes = await api.get(`/expenses/${trip._id}/balances`);
      setBalances(balRes.data.data.summary);
    } catch (err) {
      console.error('Error fetching expenses:', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'expenses') {
      loadExpensesData();
    }
  }, [activeTab, trip]);

  // Add Group Member
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberEmail) return;
    try {
      await api.put(`/trip/${trip._id}/members`, { email: newMemberEmail });
      alert('Member added successfully!');
      setNewMemberEmail('');
      loadTrip(); // Refresh trip details (group members list)
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding member.');
    }
  };

  // Add Expense
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseDesc || !expenseAmt) return;
    try {
      await api.post('/expenses/add', {
        tripId: trip._id,
        description: expenseDesc,
        amount: parseFloat(expenseAmt)
      });
      alert('Expense added successfully!');
      setExpenseDesc('');
      setExpenseAmt('');
      loadExpensesData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding expense.');
    }
  };

  // Weather Code Mapper
  const getWeatherFromCode = (code) => {
    const codes = {
      0: 'Sunny ☀️', 1: 'Mainly Clear 🌤️', 2: 'Partly Cloudy ⛅', 3: 'Overcast ☁️',
      45: 'Fog 🌫️', 48: 'Depositing Rime Fog 🌫️',
      51: 'Light Drizzle 🌧️', 53: 'Moderate Drizzle 🌧️', 55: 'Dense Drizzle 🌧️',
      61: 'Slight Rain 🌧️', 63: 'Moderate Rain 🌧️', 65: 'Heavy Rain 🌧️',
      71: 'Slight Snow ❄️', 73: 'Moderate Snow ❄️', 75: 'Heavy Snow ❄️',
      80: 'Slight Rain Showers 🌧️', 81: 'Moderate Rain Showers 🌧️', 82: 'Violent Rain Showers 🌧️',
      95: 'Thunderstorm ⛈️', 96: 'Slight Hail Storm ⛈️', 99: 'Heavy Hail Storm ⛈️'
    };
    return codes[code] || 'Cloudy ☁️';
  };

  // Download Itinerary TXT File
  const handleDownload = () => {
    if (!trip) return;
    let textContent = `SAFARIO - TRIP ITINERARY\n`;
    textContent += `=====================================\n\n`;
    textContent += `DESTINATION: ${trip.destination}\n`;
    textContent += `Members: ${trip.members} people\n`;
    textContent += `Days: ${trip.days} days\n`;
    textContent += `Budget per Person: ₹${trip.budgetPerPerson}\n`;
    textContent += `Total Budget: ₹${trip.totalBudget}\n\n`;
    textContent += `STAY OPTION:\n`;
    textContent += `${trip.stayOption.category} - ₹${trip.stayOption.estimatedPricePerNight}/night\n`;
    textContent += `${trip.stayOption.description}\n\n`;
    textContent += `DAY-WISE ITINERARY:\n`;
    textContent += `-------------------------------------\n\n`;

    trip.itinerary?.forEach(day => {
      textContent += `Day ${day.day}:\n`;
      day.activities?.forEach(activity => {
        textContent += `  • ${activity.place} (${activity.time})\n`;
        textContent += `    ${activity.description}\n`;
        textContent += `    Transport: ${activity.transportSuggestion.name} - ₹${activity.transportSuggestion.estimatedCost}\n\n`;
      });
    });

    textContent += `\n=====================================\n`;
    textContent += `Generated by Safario\nSmart Student Trip Planner\n`;

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(textContent));
    element.setAttribute('download', `safario-${trip.destination.toLowerCase()}-itinerary.txt`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Share Trip
  const handleShare = () => {
    if (!trip) return;
    const shareText = `Check out my ${trip.days}-day ${trip.destination} trip planned on Safario! ${trip.members} people, ₹${trip.budgetPerPerson} per person. 🎯✈️`;
    if (navigator.share) {
      navigator.share({
        title: 'Safario Trip Plan',
        text: shareText,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareText).then(() => {
        alert('Trip details copied to clipboard! Share with your friends.');
      });
    }
  };

  if (loading) {
    return (
      <div className="results-container">
        <div className="loading-container">
          <div className="loader"></div>
          <p>Loading your itinerary...</p>
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="results-container">
        <div className="error-container" style={{ display: 'block' }}>
          <h2>❌ Oops! Something went wrong</h2>
          <p>{error || 'Trip details could not be loaded.'}</p>
          <Link to="/plan" className="btn btn-primary">Go Back to Plan Trip</Link>
        </div>
      </div>
    );
  }

  // Stay breakdown details
  const stayPerNight = trip.stayOption.estimatedPricePerNight;
  const stayTotalPerPerson = stayPerNight * trip.days;
  const stayGrandTotal = stayTotalPerPerson * trip.members;
  const miscTotalPerPerson = Math.max(0, trip.budgetPerPerson - stayTotalPerPerson);
  const miscGrandTotal = miscTotalPerPerson * trip.members;

  return (
    <section className="result-container">
      <div className="result-wrapper">
        {/* Trip Header */}
        <div className="result-header">
          <h1 id="destinationTitle">{trip.destination} Trip</h1>
          <div className="trip-meta">
            <div className="trip-meta-item">
              <span>👥 Group Size:</span> {trip.members} people
            </div>
            <div className="trip-meta-item">
              <span>📅 Duration:</span> {trip.days} days
            </div>
            <div className="trip-meta-item">
              <span>💰 Budget:</span> ₹{trip.budgetPerPerson.toLocaleString('en-IN')} / person
            </div>
            <div className="trip-meta-item">
              <span>🏷️ Class:</span> {trip.stayOption?.budgetStatus || 'Standard'}
            </div>
          </div>
          <div className="trip-actions" style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '20px' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleDownload}>📥 Download TXT</button>
            <button className="btn btn-secondary btn-sm" onClick={handleShare}>📤 Share Trip</button>
            <Link to="/plan" className="btn btn-primary btn-sm">Plan Another Trip</Link>
          </div>
        </div>

        {/* Weather Widget */}
        <div className="weather-widget" style={{ marginBottom: '30px' }}>
          {weatherLoading ? (
            <div className="weather-loading">
              <div className="spinner"></div>
              <p>Fetching local weather...</p>
            </div>
          ) : weather ? (
            <div>
              <h3 style={{ color: 'white', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', fontSize: '1.1rem' }}>
                <span>🌍 Weather in {trip.destination}</span>
                <span style={{ fontSize: '0.85rem', opacity: 0.8 }}>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
              </h3>
              
              <div className="weather-main">
                <div className="weather-icon">☀️</div>
                <div>
                  <div className="weather-temp">{weather.temp}°C</div>
                  <div className="weather-desc">{getWeatherFromCode(weather.code)}</div>
                </div>
              </div>

              <div className="weather-meta">
                {weather.forecast.map((day, idx) => (
                  <div key={idx} className="weather-meta-item" style={{ background: 'rgba(255,255,255,0.1)', padding: '8px 14px', borderRadius: '10px', flexDirection: 'column', gap: '2px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', opacity: 0.8 }}>{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                    <span style={{ fontSize: '1.1rem' }}>{getWeatherFromCode(day.code).split(' ').pop()}</span>
                    <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{day.max}° / {day.min}°</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ color: 'white', margin: 0 }}>Weather details currently unavailable.</p>
          )}
        </div>

        {/* Quick Summary Cards (Stay Grid) */}
        <div className="stay-details-grid" style={{ marginBottom: '30px' }}>
          <div className="stay-detail-item">
            <div className="stay-detail-label">👥 Group Size</div>
            <div className="stay-detail-value">{trip.members} people</div>
          </div>
          <div className="stay-detail-item">
            <div className="stay-detail-label">📅 Duration</div>
            <div className="stay-detail-value">{trip.days} days</div>
          </div>
          <div className="stay-detail-item">
            <div className="stay-detail-label">💰 Total Budget</div>
            <div className="stay-detail-value price">₹{trip.totalBudget?.toLocaleString('en-IN')}</div>
          </div>
          <div className="stay-detail-item">
            <div className="stay-detail-label">🏨 Stay Type</div>
            <div className="stay-detail-value">{trip.stayOption?.category}</div>
          </div>
        </div>

        {/* Accommodation Stay Recommendation */}
        <div className="stay-card" style={{ marginBottom: '30px' }}>
          <span className="stay-badge">🏨 Stay Recommendations</span>
          <h2 className="stay-name">Accommodation Details</h2>
          
          <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', padding: '16px 20px', borderRadius: 'var(--radius-sm)', marginBottom: '24px' }}>
            <h4 style={{ marginBottom: '6px', color: 'var(--text-primary)', fontSize: '0.92rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>📍 Recommended Areas to Stay</h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }} dangerouslySetInnerHTML={{ __html: trip.stayOption?.bestAreas || '' }}></p>
          </div>

          <div className="stay-details-grid">
            <div className="stay-detail-item" style={{ background: '#FFFDF9', borderColor: '#FCD34D' }}>
              <div className="stay-detail-label" style={{ color: '#B45309' }}>🎒 Budget & Hostels</div>
              <ul style={{ paddingLeft: '18px', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                {trip.stayOption?.hotels?.budget?.map((hotel, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>{hotel}</li>
                )) || <li>No hostels recommended.</li>}
              </ul>
            </div>

            <div className="stay-detail-item" style={{ background: '#F8FAFC', borderColor: '#CBD5E1' }}>
              <div className="stay-detail-label" style={{ color: '#475569' }}>🏨 Mid-Range & Hotels</div>
              <ul style={{ paddingLeft: '18px', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                {trip.stayOption?.hotels?.moderate?.map((hotel, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>{hotel}</li>
                )) || <li>No hotels recommended.</li>}
              </ul>
            </div>

            <div className="stay-detail-item" style={{ background: '#FDF8FF', borderColor: '#E9D5FF' }}>
              <div className="stay-detail-label" style={{ color: '#7E22CE' }}>✨ Premium & Luxury</div>
              <ul style={{ paddingLeft: '18px', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                {trip.stayOption?.hotels?.premium?.map((hotel, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>{hotel}</li>
                )) || <li>No luxury stay recommendations.</li>}
              </ul>
            </div>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="result-tabs">
          <button 
            className={`result-tab ${activeTab === 'itinerary' ? 'active' : ''}`}
            onClick={() => setActiveTab('itinerary')}
          >
            Itinerary Plan
          </button>
          <button 
            className={`result-tab ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('expenses')}
          >
            Group Expenses 💸
          </button>
        </div>

        {/* ITINERARY TAB VIEW */}
        {activeTab === 'itinerary' && (
          <div>
            <div style={{ marginBottom: '40px' }}>
              <h2 style={{ marginBottom: '20px', color: 'var(--text-primary)' }}>📍 Your Day-wise Itinerary</h2>
              <div>
                {trip.itinerary?.map((day, dIdx) => (
                  <div key={dIdx} className="day-card">
                    <div className="day-header">
                      <div className="day-number">{day.day}</div>
                      <div>
                        <h3 className="day-title">Day {day.day}</h3>
                        <p className="day-subtitle">Activities and plans scheduled for this day</p>
                      </div>
                    </div>
                    <div className="activities-list">
                      {day.activities?.map((activity, aIdx) => (
                        <div key={aIdx} className="activity-item">
                          <div className="activity-time">{activity.time}</div>
                          <div className="activity-icon">
                            {activity.isDining ? '🥗' : (activity.isPitstop ? '🛣️' : '📍')}
                          </div>
                          <div className="activity-content">
                            <h4 className="activity-name">{activity.place}</h4>
                            <p className="activity-desc">{activity.description}</p>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-block', marginTop: '6px', background: 'var(--bg)', padding: '4px 10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                              🚗 {activity.transportSuggestion?.name} (Est: ₹{activity.transportSuggestion?.estimatedCost})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Budget Breakdown Table */}
            <div className="stay-card" style={{ marginBottom: '30px' }}>
              <span className="stay-badge" style={{ background: 'linear-gradient(135deg, #10b981, #34d399)', boxShadow: '0 2px 6px rgba(16,185,129,0.3)' }}>💵 Financials</span>
              <h2 className="stay-name">Budget Breakdown</h2>
              
              <div style={{ overflowX: 'auto', marginTop: '20px' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Expense Item</th>
                      <th>Cost per Person</th>
                      <th>Group Total ({trip.members} pax)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>🏨 Accommodation ({trip.days} nights)</td>
                      <td>₹{stayTotalPerPerson.toLocaleString('en-IN')}</td>
                      <td style={{ fontWeight: 600 }}>₹{stayGrandTotal.toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                      <td>🥗 Food & Activities (estimated)</td>
                      <td>₹{miscTotalPerPerson.toLocaleString('en-IN')}</td>
                      <td style={{ fontWeight: 600 }}>₹{miscGrandTotal.toLocaleString('en-IN')}</td>
                    </tr>
                    <tr style={{ background: 'var(--bg)', fontWeight: 'bold' }}>
                      <td style={{ color: 'var(--text-primary)' }}>📊 Total Estimated Budget</td>
                      <td style={{ color: 'var(--accent)', fontSize: '1.1rem' }}>₹{trip.budgetPerPerson.toLocaleString('en-IN')}</td>
                      <td style={{ color: 'var(--accent)', fontSize: '1.1rem' }}>₹{trip.totalBudget.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tips Section */}
            <div className="stay-card" style={{ marginBottom: '30px' }}>
              <span className="stay-badge" style={{ background: 'linear-gradient(135deg, #3b82f6, #60a5fa)', boxShadow: '0 2px 6px rgba(59,130,246,0.3)' }}>💡 Insider Info</span>
              <h2 className="stay-name">Travel Tips & Recommendations</h2>
              
              <div className="stay-details-grid">
                <div className="stay-detail-item">
                  <div className="stay-detail-label">🚌 Transport</div>
                  <div className="stay-detail-value" style={{ fontWeight: 'normal', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: '1.5' }}>
                    Pre-book buses or cabs for long distances. Local auto-rickshaws are cheapest for city travel.
                  </div>
                </div>
                <div className="stay-detail-item">
                  <div className="stay-detail-label">🍽️ Food</div>
                  <div className="stay-detail-value" style={{ fontWeight: 'normal', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: '1.5' }}>
                    Eat at local restaurants and street food stalls for authentic and budget-friendly meals.
                  </div>
                </div>
                <div className="stay-detail-item">
                  <div className="stay-detail-label">🎫 Activities</div>
                  <div className="stay-detail-value" style={{ fontWeight: 'normal', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: '1.5' }}>
                    Book activities in advance online for discounts. Group bookings often get special rates.
                  </div>
                </div>
                <div className="stay-detail-item">
                  <div className="stay-detail-label">🛍️ Shopping</div>
                  <div className="stay-detail-value" style={{ fontWeight: 'normal', fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: '1.5' }}>
                    Visit local markets and bazaars for authentic souvenirs and crafts at better prices.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EXPENSES TAB VIEW */}
        {activeTab === 'expenses' && (
          <div style={{ paddingTop: '10px' }}>
            <h2 style={{ marginBottom: '20px', color: 'var(--text-primary)' }}>💸 Group Expenses</h2>
            
            {/* Group Members List */}
            <div className="expense-form">
              <h3>👥 Group Members</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', margin: '15px 0' }}>
                {trip.groupMembers?.map((member, idx) => (
                  <span key={idx} style={{ padding: '8px 16px', background: 'rgba(232, 98, 42, 0.08)', color: 'var(--accent)', borderRadius: '20px', fontWeight: 600, fontSize: '0.88rem', border: '1px solid rgba(232, 98, 42, 0.18)' }}>
                    👤 {member.name}
                  </span>
                ))}
              </div>
              
              <form onSubmit={handleAddMember} className="expense-inputs" style={{ gridTemplateColumns: '1fr auto' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <input 
                    type="email" 
                    placeholder="Enter friend's email" 
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary">Add Member</button>
              </form>
            </div>

            {/* Add Expense Form */}
            <div className="expense-form">
              <h3>➕ Add Expense</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9em', marginBottom: '10px' }}>Expense will be split equally among all members.</p>
              <form onSubmit={handleAddExpense} className="expense-inputs">
                <div className="form-group" style={{ margin: 0 }}>
                  <input 
                    type="text" 
                    placeholder="Description (e.g., Dinner)" 
                    value={expenseDesc}
                    onChange={(e) => setExpenseDesc(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <input 
                    type="number" 
                    placeholder="Amount (₹)" 
                    value={expenseAmt}
                    onChange={(e) => setExpenseAmt(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary">Save Expense</button>
              </form>
            </div>

            {/* Expenses List & Balances Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div className="expense-form" style={{ margin: 0 }}>
                <h3>📜 Recent Expenses</h3>
                <div className="expense-list" style={{ marginTop: '15px' }}>
                  {expenses.length > 0 ? expenses.map((exp, idx) => (
                    <div key={idx} className="expense-item">
                      <div className="expense-item-left">
                        <div className="expense-item-desc">{exp.description}</div>
                        <div className="expense-item-by">Paid by: {exp.paidBy?.name}</div>
                      </div>
                      <span className="expense-item-amount">₹{exp.amount}</span>
                    </div>
                  )) : <div style={{ padding: '12px 0', color: 'var(--text-muted)', textAlign: 'center' }}>No expenses recorded yet.</div>}
                </div>
              </div>
              
              <div className="balances-section">
                <h3 style={{ color: '#166534', marginBottom: '15px' }}>⚖️ Balances (Who owes whom)</h3>
                <div>
                  {balances.length > 0 ? balances.map((bal, idx) => (
                    <div key={idx} className="balance-item">
                      <span>💸</span>
                      <span style={{ fontWeight: 600, color: '#1E1E2F' }}>{bal}</span>
                    </div>
                  )) : <div style={{ padding: '10px 0', color: '#166534', fontWeight: 600, textAlign: 'center' }}>All balances are clear! 🎉</div>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="cta" style={{ borderRadius: 'var(--radius)', marginTop: '40px', background: 'var(--surface)' }}>
          <div className="cta-content">
            <h2>Ready to experience your adventure?</h2>
            <p>Save this itinerary and share it with your friends</p>
            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={handleDownload}>📥 Download Itinerary</button>
              <Link to="/plan" className="btn btn-secondary">Create New Trip</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
