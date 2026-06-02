// ─────────────────────────────────────────────────────────────
//  services/api.js  —  Axios HTTP client
//
//  Creates a single pre-configured axios instance (API) that all
//  components use to talk to the FastAPI backend.
//
//  Two interceptors are added:
//  • REQUEST  — automatically adds the JWT token to every request
//  • RESPONSE — automatically redirects to /login on 401 Unauthorized
// ─────────────────────────────────────────────────────────────

import axios from 'axios';

// Create an axios instance with the backend base URL.
// In development this is http://localhost:8000 (set in .env).
// In production it should be your real domain.
const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
});

// ── REQUEST interceptor ──────────────────────────────────────
// Runs before every request is sent.
// If the user is logged in, adds their JWT to the Authorization header.
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('dalil_token');   // read saved token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`; // attach it to the request
  }
  return config;    // always return the (possibly modified) config
});

// ── RESPONSE interceptor ─────────────────────────────────────
// Runs after every response arrives.
// On success: just pass the response through.
// On error 401 (token expired / invalid): clear session and redirect to login.
API.interceptors.response.use(
  (res) => res,     // success — return the response as-is
  (err) => {
    if (err.response?.status === 401) {
      // Token is invalid or expired — clean up and force re-login
      localStorage.removeItem('dalil_token');
      localStorage.removeItem('dalil_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);   // pass the error to the calling code's .catch()
  }
);

// ── Auth API calls ───────────────────────────────────────────
export const authAPI = {
  register: (data) => API.post('/api/auth/register', data),   // create new account
  login:    (data) => API.post('/api/auth/login',    data),   // login → returns token
  me:       ()     => API.get('/api/auth/me'),                // get current user profile
};

// ── Services API calls ───────────────────────────────────────
export const servicesAPI = {
  list:       (params) => API.get('/api/services',          { params }),  // get list with filters
  get:        (id)     => API.get(`/api/services/${id}`),               // get one service
  create:     (data)   => API.post('/api/services',         data),       // admin: create
  update:     (id, d)  => API.put(`/api/services/${id}`,    d),          // admin: update
  delete:     (id)     => API.delete(`/api/services/${id}`),            // admin: soft-delete
  categories: ()       => API.get('/api/services/categories/all'),      // get category list
};

// ── User management API calls (admin only) ───────────────────
export const usersAPI = {
  list:   ()        => API.get('/api/users'),                      // list all users
  update: (id, d)   => API.put(`/api/users/${id}`, d),             // change pack/role/status
  delete: (id)      => API.delete(`/api/users/${id}`),             // delete a user
};

// ── Admin statistics API call ────────────────────────────────
export const adminAPI = {
  stats: () => API.get('/api/admin/stats'),    // dashboard numbers + chart data
};

// ── Chatbot API call ─────────────────────────────────────────
export const chatbotAPI = {
  message: (data) => API.post('/api/chatbot/message', data),  // send a message, get a reply
};

export default API;
