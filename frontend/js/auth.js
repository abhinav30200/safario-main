// ==============================================
// Safario Auth Utility
// Shared across all frontend pages
// ==============================================

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE = isLocal 
  ? 'http://localhost:5000/api' 
  : 'https://safario.onrender.com/api';

// --- Token & User management ---
function getToken() {
  return localStorage.getItem('safario_token');
}

function getUser() {
  const user = localStorage.getItem('safario_user');
  return user ? JSON.parse(user) : null;
}

function isLoggedIn() {
  return !!getToken();
}

function isAdmin() {
  const user = getUser();
  return user && user.role === 'admin';
}

function logout() {
  localStorage.removeItem('safario_token');
  localStorage.removeItem('safario_user');
  window.location.href = 'index.html';
}

function saveAuth(token, user) {
  localStorage.setItem('safario_token', token);
  localStorage.setItem('safario_user', JSON.stringify(user));
}

// --- Authenticated fetch helper ---
async function authFetch(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return fetch(url, { ...options, headers });
}

// --- Dynamic Navbar ---
function updateNavbar() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks) return;

  // Remove existing auth links
  navLinks.querySelectorAll('.auth-link').forEach(el => el.remove());

  if (isLoggedIn()) {
    const user = getUser();
    const firstLink = navLinks.querySelector('.nav-link'); // "Home" link

    // Greeting inserted BEFORE Home
    const greet = document.createElement('span');
    greet.className = 'nav-link auth-link auth-greet'; // Using CSS class
    greet.textContent = `Hi, ${user.name}`;
    if (firstLink) {
      navLinks.insertBefore(greet, firstLink);
    } else {
      navLinks.appendChild(greet);
    }

    // Admin link (appended after Plan Trip)
    if (isAdmin()) {
      const adminLink = document.createElement('a');
      adminLink.href = 'admin.html';
      adminLink.className = 'nav-link auth-link';
      adminLink.textContent = '🛡️ Admin';
      navLinks.appendChild(adminLink);
    }

    // My Trips link
    const tripsLink = document.createElement('a');
    tripsLink.href = 'my-trips.html';
    tripsLink.className = 'nav-link auth-link';
    tripsLink.textContent = '📋 My Trips';
    navLinks.appendChild(tripsLink);

    // Logout link (always last)
    const logoutLink = document.createElement('a');
    logoutLink.href = '#';
    logoutLink.className = 'nav-link nav-cta auth-link';
    logoutLink.textContent = 'Logout';
    logoutLink.addEventListener('click', (e) => { e.preventDefault(); logout(); });
    navLinks.appendChild(logoutLink);
  } else {
    const loginLink = document.createElement('a');
    loginLink.href = 'login.html';
    loginLink.className = 'nav-link auth-link';
    loginLink.textContent = 'Login';
    navLinks.appendChild(loginLink);

    const signupLink = document.createElement('a');
    signupLink.href = 'signup.html';
    signupLink.className = 'nav-link nav-cta auth-link';
    signupLink.textContent = 'Sign Up';
    navLinks.appendChild(signupLink);
  }
}

// Auto-update navbar on page load
document.addEventListener('DOMContentLoaded', updateNavbar);
