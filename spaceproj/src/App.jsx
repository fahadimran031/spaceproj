import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "./LandingPage";
import MainApp from "./MainApp";
import LoginSignup from "./loginpage-signup";
import ChatPage from "./ChatPage";
import SolarSystem from "./SolarSystem";
import SpaceGame from "./SpaceGame";
import ContestPage from "./ContestPage";
import AdminPage from "./AdminPage";
import ProtectedRoute from "./ProtectedRoute";

// If you *really* want "/" to bounce when truly logged in, you can implement
// a server-backed check here. For now we keep it simple & predictable:
// landing page is always shown at "/", avoiding accidental jumps.
function HomeGate() {
  return <LandingPage />;
}

function RequireAdmin({ children }) {
  const ok = sessionStorage.getItem("contest_admin_session") === "1";
  return ok ? children : <Navigate to="/contest" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Root → Landing (no client-only redirect) */}
        <Route path="/" element={<HomeGate />} />

        {/* Main app (post-login destination) — now protected */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          }
        />

        {/* Auth page */}
        <Route path="/login-signup" element={<LoginSignup />} />

        {/* Protected sections */}
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />

        {/* Alias /solar → /solar-system */}
        <Route path="/solar" element={<Navigate to="/solar-system" replace />} />

        <Route
          path="/solar-system"
          element={
            <ProtectedRoute>
              <SolarSystem />
            </ProtectedRoute>
          }
        />

        <Route
          path="/space-game"
          element={
            <ProtectedRoute>
              <SpaceGame />
            </ProtectedRoute>
          }
        />

        <Route
          path="/contest"
          element={
            <ProtectedRoute>
              <ContestPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/contest/admin"
          element={
            <ProtectedRoute>
              <RequireAdmin>
                <AdminPage />
              </RequireAdmin>
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<div style={{ padding: 20 }}>Not found</div>} />
      </Routes>
    </BrowserRouter>
  );
}
