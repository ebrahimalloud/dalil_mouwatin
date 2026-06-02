// ─────────────────────────────────────────────────────────────
//  App.jsx  —  Root component and application router
//
//  This file:
//  1. Wraps everything in AuthProvider (global login state)
//  2. Sets up React Router with all page routes
//  3. Splits routes into two layouts:
//     • Citizen layout  — public pages with Navbar + Chatbot
//     • Admin layout    — protected pages with sidebar (no Navbar)
//  4. Loads the global Moroccan CSS design system
//  5. Sets up toast notifications
// ─────────────────────────────────────────────────────────────

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';    // pop-up success/error notifications
import { AuthProvider } from './context/AuthContext';

// Load i18n (language system) as a side effect — must be imported before any component uses t()
import './i18n';

// Global Moroccan design system CSS
import './styles/moroccan.css';

// ── Shared components (shown on every page) ──────────────────
import Navbar  from './components/shared/Navbar';
import Chatbot from './components/shared/Chatbot';

// ── Citizen-facing pages ─────────────────────────────────────
import HomePage         from './pages/citizen/HomePage';
import ServicesPage     from './pages/citizen/ServicesPage';
import ServiceDetailPage from './pages/citizen/ServiceDetailPage';
import LoginPage        from './pages/citizen/LoginPage';
import RegisterPage     from './pages/citizen/RegisterPage';

// ── Admin pages ───────────────────────────────────────────────
import AdminLayout    from './pages/admin/AdminLayout';      // wraps all admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminServices  from './pages/admin/AdminServices';
import AdminUsers     from './pages/admin/AdminUsers';


// ── CitizenLayout ─────────────────────────────────────────────
// Renders the top Navbar and the floating Chatbot button
// on top of every public page.
function CitizenLayout() {
  return (
    <>
      <Navbar />
      <Chatbot />
    </>
  );
}


// ── App ───────────────────────────────────────────────────────
export default function App() {
  return (
    // AuthProvider makes login state available to all components
    <AuthProvider>
      <BrowserRouter>

        {/* Toast notification container — shows success/error pop-ups */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              fontFamily: 'Inter, sans-serif',
              borderRadius: 12,
              fontSize: '0.875rem',
            },
            success: { iconTheme: { primary: 'var(--color-green)',  secondary: 'white' } },
            error:   { iconTheme: { primary: 'var(--color-red)',    secondary: 'white' } },
          }}
        />

        <Routes>

          {/* ── Admin routes ─────────────────────────────────── */}
          {/* AdminLayout checks the user is an admin and shows the sidebar.
              Child routes render in the <Outlet /> inside AdminLayout. */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index           element={<AdminDashboard />} />   {/* /admin */}
            <Route path="services" element={<AdminServices />}  />   {/* /admin/services */}
            <Route path="users"    element={<AdminUsers />}     />   {/* /admin/users */}
          </Route>

          {/* ── Citizen routes ───────────────────────────────── */}
          {/* All citizen pages share the same Navbar + Chatbot wrapper */}
          <Route
            path="/*"
            element={
              <>
                <CitizenLayout />
                <Routes>
                  <Route path="/"             element={<HomePage />}          />
                  <Route path="/services"     element={<ServicesPage />}      />
                  <Route path="/services/:id" element={<ServiceDetailPage />} />
                  <Route path="/login"        element={<LoginPage />}         />
                  <Route path="/register"     element={<RegisterPage />}      />
                  {/* Redirect any unknown path back to home */}
                  <Route path="*"             element={<Navigate to="/" replace />} />
                </Routes>
              </>
            }
          />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
