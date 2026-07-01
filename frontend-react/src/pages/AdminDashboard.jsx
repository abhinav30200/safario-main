import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { isLoggedIn, isAdmin } from '../utils/api';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Stats State
  const [stats, setStats] = useState({ totalUsers: '-', totalTrips: '-' });
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentTrips, setRecentTrips] = useState([]);

  // Users & Trips List State
  const [usersList, setUsersList] = useState([]);
  const [tripsList, setTripsList] = useState([]);

  // Analytics Canvas Refs
  const destChartRef = useRef(null);
  const dailyChartRef = useRef(null);

  // Auth Guard
  useEffect(() => {
    if (!isLoggedIn() || !isAdmin()) {
      setAuthorized(false);
    } else {
      setAuthorized(true);
      loadDashboard();
      loadUsers();
      loadTrips();
    }
  }, [navigate]);

  // Draw Charts on Tab Switch
  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalytics();
    }
  }, [activeTab]);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      if (res.data && res.data.success) {
        setStats({
          totalUsers: res.data.data.totalUsers,
          totalTrips: res.data.data.totalTrips
        });
        setRecentUsers(res.data.data.recentUsers);
        setRecentTrips(res.data.data.recentTrips);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      if (res.data && res.data.success) {
        setUsersList(res.data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadTrips = async () => {
    try {
      const res = await api.get('/admin/trips');
      if (res.data && res.data.success) {
        setTripsList(res.data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadAnalytics = async () => {
    try {
      const res = await api.get('/admin/analytics');
      if (res.data && res.data.success) {
        drawBarChart(res.data.data.popularDestinations);
        drawLineChart(res.data.data.tripsPerDay);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const drawBarChart = (chartData) => {
    const canvas = destChartRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.parentElement.clientWidth - 48;
    canvas.height = 250;

    if (!chartData || chartData.length === 0) {
      ctx.fillStyle = '#999';
      ctx.font = '14px sans-serif';
      ctx.fillText('No data available yet', canvas.width / 2 - 60, 125);
      return;
    }

    const max = Math.max(...chartData.map(d => d.count));
    const barW = Math.min(50, (canvas.width - 60) / chartData.length - 10);
    const chartH = 150;
    const startX = 50;
    const startY = 40;

    const gradient = ctx.createLinearGradient(0, startY, 0, startY + chartH);
    gradient.addColorStop(0, '#FF7A59');
    gradient.addColorStop(1, '#FFB703');

    ctx.strokeStyle = '#f0f0f0';
    ctx.beginPath(); 
    ctx.moveTo(startX, startY + chartH); 
    ctx.lineTo(canvas.width - 20, startY + chartH); 
    ctx.stroke();
    
    ctx.strokeStyle = '#f8f8f8';
    ctx.fillStyle = '#666';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = startY + (chartH / 4) * i;
      ctx.beginPath(); 
      ctx.moveTo(startX, y); 
      ctx.lineTo(canvas.width - 20, y); 
      ctx.stroke();
      ctx.fillText(Math.round(max - (max / 4) * i), startX - 10, y + 4);
    }

    chartData.forEach((d, i) => {
      const h = max > 0 ? (d.count / max) * chartH : 0;
      const x = startX + 10 + i * (barW + 15);
      const y = startY + chartH - h;

      ctx.fillStyle = gradient;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barW, h, [6, 6, 0, 0]);
      } else {
        ctx.rect(x, y, barW, h);
      }
      ctx.fill();

      ctx.fillStyle = '#333';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.count, x + barW / 2, y - 8);

      ctx.save();
      ctx.fillStyle = '#666';
      ctx.font = '500 11px sans-serif';
      ctx.translate(x + barW / 2, startY + chartH + 12);
      ctx.rotate(-Math.PI / 4);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(d._id.substring(0, 12) + (d._id.length > 12 ? '...' : ''), 0, 0);
      ctx.restore();
    });
  };

  const drawLineChart = (chartData) => {
    const canvas = dailyChartRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.parentElement.clientWidth - 48;
    canvas.height = 250;

    if (!chartData || chartData.length === 0) {
      ctx.fillStyle = '#999';
      ctx.font = '14px sans-serif';
      ctx.fillText('No data available yet', canvas.width / 2 - 60, 125);
      return;
    }

    const max = Math.max(...chartData.map(d => d.count), 1);
    const chartW = canvas.width - 80;
    const chartH = 150;
    const startX = 50;
    const startY = 40;

    ctx.strokeStyle = '#e8e8e8';
    ctx.fillStyle = '#666';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = startY + (chartH / 4) * i;
      ctx.beginPath(); 
      ctx.moveTo(startX, y); 
      ctx.lineTo(startX + chartW, y); 
      ctx.stroke();
      ctx.fillText(Math.round(max - (max / 4) * i), startX - 10, y + 4);
    }

    const gradient = ctx.createLinearGradient(0, startY, 0, startY + chartH);
    gradient.addColorStop(0, 'rgba(255,122,89,0.4)');
    gradient.addColorStop(1, 'rgba(255,183,3,0.05)');

    ctx.beginPath();
    chartData.forEach((d, i) => {
      const x = startX + (i / Math.max(chartData.length - 1, 1)) * chartW;
      const y = startY + chartH - (d.count / max) * chartH;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#FF7A59';
    ctx.lineWidth = 3;
    ctx.stroke();

    const lastX = startX + ((chartData.length - 1) / Math.max(chartData.length - 1, 1)) * chartW;
    ctx.lineTo(lastX, startY + chartH);
    ctx.lineTo(startX, startY + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    chartData.forEach((d, i) => {
      const x = startX + (i / Math.max(chartData.length - 1, 1)) * chartW;
      const y = startY + chartH - (d.count / max) * chartH;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FF7A59';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    const step = Math.max(1, Math.floor(chartData.length / 8));
    chartData.forEach((d, i) => {
      if (i % step === 0 || i === chartData.length - 1) {
        const x = startX + (i / Math.max(chartData.length - 1, 1)) * chartW;
        ctx.save();
        ctx.fillStyle = '#666';
        ctx.font = '500 11px sans-serif';
        ctx.translate(x, startY + chartH + 12);
        ctx.rotate(-Math.PI / 4);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(d._id.substring(5), 0, 0);
        ctx.restore();
      }
    });
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user and all their trips?')) return;
    try {
      const res = await api.delete(`/admin/users/${id}`);
      if (res.data && res.data.success) {
        setUsersList(usersList.filter(u => u._id !== id));
        loadDashboard();
        loadTrips();
      }
    } catch (e) {
      alert('Error deleting user');
    }
  };

  const deleteTrip = async (id) => {
    if (!window.confirm('Delete this trip?')) return;
    try {
      const res = await api.delete(`/admin/trips/${id}`);
      if (res.data && res.data.success) {
        setTripsList(tripsList.filter(t => t._id !== id));
        loadDashboard();
      }
    } catch (e) {
      alert('Error deleting trip');
    }
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  if (!authorized) {
    return (
      <div className="access-denied">
        <h1>🚫 Access Denied</h1>
        <p style={{ color: 'rgba(0,0,0,0.5)' }}>You need admin privileges to access this page.</p>
        <Link to="/" style={{
          background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
          color: 'white',
          padding: '14px 30px',
          borderRadius: '30px',
          textDecoration: 'none',
          fontWeight: 700,
          marginTop: '2rem',
          display: 'inline-block',
          boxShadow: 'var(--shadow)'
        }}>Go Home</Link>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>🛡️ Admin Panel</h1>
        <p>Monitor and manage the Safario platform</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-number">{stats.totalUsers}</div>
          <div className="stat-label">Total Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✈️</div>
          <div className="stat-number">{stats.totalTrips}</div>
          <div className="stat-label">Total Trips</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        <button className={`admin-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>📊 Overview</button>
        <button className={`admin-tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>👥 Users</button>
        <button className={`admin-tab ${activeTab === 'trips' ? 'active' : ''}`} onClick={() => setActiveTab('trips')}>✈️ Trips</button>
        <button className={`admin-tab ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>📈 Analytics</button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          <div className="recent-section">
            <h3>🕐 Latest Users</h3>
            <div className="recent-list">
              {recentUsers.length > 0 ? recentUsers.map((u, idx) => (
                <div className="recent-item" key={idx}>
                  <div className="icon">👤</div>
                  <div className="info">
                    <div className="name">{u.name}</div>
                    <div className="detail">{u.email} · <span className={`role-badge ${u.role === 'admin' ? 'role-admin' : 'role-user'}`}>{u.role}</span></div>
                  </div>
                  <div className="time">{timeAgo(u.createdAt)}</div>
                </div>
              )) : <div className="loading-text">No users yet</div>}
            </div>
          </div>
          <div className="recent-section">
            <h3>🕐 Latest Trips</h3>
            <div className="recent-list">
              {recentTrips.length > 0 ? recentTrips.map((t, idx) => (
                <div className="recent-item" key={idx}>
                  <div className="icon">📍</div>
                  <div className="info">
                    <div className="name">{t.destination}</div>
                    <div className="detail">{t.members} members · {t.days} days · ₹{t.totalBudget?.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="time">{timeAgo(t.createdAt)}</div>
                </div>
              )) : <div className="loading-text">No trips yet</div>}
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Action</th></tr>
            </thead>
            <tbody>
              {usersList.length > 0 ? usersList.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className={`role-badge ${u.role === 'admin' ? 'role-admin' : 'role-user'}`}>{u.role}</span></td>
                  <td>{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td>{u.role === 'admin' ? '-' : <button className="btn-danger" onClick={() => deleteUser(u._id)}>Delete</button>}</td>
                </tr>
              )) : <tr><td colSpan="5" className="loading-text">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {/* Trips Tab */}
      {activeTab === 'trips' && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Destination</th><th>User</th><th>Members</th><th>Days</th><th>Budget</th><th>Date</th><th>Action</th></tr>
            </thead>
            <tbody>
              {tripsList.length > 0 ? tripsList.map((t) => (
                <tr key={t._id}>
                  <td>{t.destination}</td>
                  <td>{t.userId?.name || 'Unknown'}</td>
                  <td>{t.members}</td>
                  <td>{t.days}</td>
                  <td>₹{t.totalBudget?.toLocaleString('en-IN')}</td>
                  <td>{new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td><button className="btn-danger" onClick={() => deleteTrip(t._id)}>Delete</button></td>
                </tr>
              )) : <tr><td colSpan="7" className="loading-text">No trips found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="charts-row">
          <div className="chart-card">
            <h3>🌍 Most Popular Destinations</h3>
            <canvas ref={destChartRef}></canvas>
          </div>
          <div className="chart-card">
            <h3>📅 Trips Per Day (Last 30 Days)</h3>
            <canvas ref={dailyChartRef}></canvas>
          </div>
        </div>
      )}
    </div>
  );
}
