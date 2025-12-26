// src/ProtectedRoute.jsx
import { Navigate, useLocation } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const authed = sessionStorage.getItem("auth") === "1";
  const location = useLocation();
  return authed ? children : <Navigate to="/login-signup" replace state={{ from: location }} />;
}
