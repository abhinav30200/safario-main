import axios from 'axios';

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
export const API_BASE = import.meta.env.VITE_API_URL || (isLocal 
  ? 'http://localhost:5000/api' 
  : 'https://pxn5sjny1b.execute-api.us-east-1.amazonaws.com/api');

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('safario_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const getToken = () => localStorage.getItem('safario_token');
export const getUser = () => {
  const user = localStorage.getItem('safario_user');
  return user ? JSON.parse(user) : null;
};
export const isLoggedIn = () => !!getToken();
export const isAdmin = () => {
  const user = getUser();
  return user && user.role === 'admin';
};
export const logout = () => {
  localStorage.removeItem('safario_token');
  localStorage.removeItem('safario_user');
  window.location.href = '/';
};
export const saveAuth = (token, user) => {
  localStorage.setItem('safario_token', token);
  localStorage.setItem('safario_user', JSON.stringify(user));
};

export default api;
