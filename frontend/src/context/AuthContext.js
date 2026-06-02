// ─────────────────────────────────────────────────────────────
//  context/AuthContext.js  —  Global authentication state
//
//  React Context shares data across ALL components without
//  passing props manually through every level.
//
//  What it provides to the whole app:
//  • user        — the logged-in user object (or null)
//  • loading     — true while a login/register request is in progress
//  • login()     — send credentials, store token, update user state
//  • register()  — create account, store token, update user state
//  • logout()    — clear token and user state
//  • isAdmin     — shortcut: true if user.role === 'admin'
//  • isAuthenticated — shortcut: true if user is not null
// ─────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState } from 'react';
import { authAPI } from '../services/api';

// Create the context object — holds all auth state and functions
const AuthContext = createContext(null);


// ── AuthProvider ─────────────────────────────────────────────
// Wrap your app in this component so all children can use useAuth()
export function AuthProvider({ children }) {

  // Initialise user from localStorage so they stay logged in after a page refresh.
  // JSON.parse converts the stored string back into a user object.
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dalil_user'));
    } catch {
      return null;   // if localStorage is corrupted, start logged out
    }
  });

  // True while a login or register HTTP request is pending
  const [loading, setLoading] = useState(false);


  // ── login ─────────────────────────────────────────────────
  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await authAPI.login({ email, password });   // call POST /api/auth/login

      // Save the token and user to localStorage (survives page refresh)
      localStorage.setItem('dalil_token', data.access_token);
      localStorage.setItem('dalil_user',  JSON.stringify(data.user));

      setUser(data.user);   // update React state — all components re-render
      return data.user;     // return user so the calling component can redirect
    } finally {
      setLoading(false);    // always stop the spinner, even on error
    }
  };


  // ── register ─────────────────────────────────────────────
  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const { data } = await authAPI.register({ name, email, password });

      localStorage.setItem('dalil_token', data.access_token);
      localStorage.setItem('dalil_user',  JSON.stringify(data.user));

      setUser(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  };


  // ── logout ────────────────────────────────────────────────
  const logout = () => {
    localStorage.removeItem('dalil_token');   // delete saved token
    localStorage.removeItem('dalil_user');    // delete saved user
    setUser(null);                            // clear React state
    // Components that read user will re-render and show logged-out UI
  };


  // Convenience booleans used throughout the app
  const isAdmin         = user?.role === 'admin';
  const isAuthenticated = !!user;   // !! converts object/null to true/false


  return (
    // Provide all values to every component inside the tree
    <AuthContext.Provider value={{
      user, loading,
      login, register, logout,
      isAdmin, isAuthenticated,
    }}>
      {children}
    </AuthContext.Provider>
  );
}


// ── useAuth hook ─────────────────────────────────────────────
// Any component can call const { user, login, logout } = useAuth();
// instead of importing AuthContext directly.
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
