import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import PlanTrip from './pages/PlanTrip';
import TripResult from './pages/TripResult';
import MyTrips from './pages/MyTrips';
import Community from './pages/Community';
import AdminDashboard from './pages/AdminDashboard';

import './css/style.css';
import './css/community.css';

export default function App() {
  return (
    <Router>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg)' }}>
        <Navbar />
        <main style={{ flex: 1 }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/plan" element={<PlanTrip />} />
            <Route path="/result" element={<TripResult />} />
            <Route path="/my-trips" element={<MyTrips />} />
            <Route path="/community" element={<Community />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}
