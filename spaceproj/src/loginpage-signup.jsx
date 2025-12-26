// src/loginpage-signup.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import "./login.css";
import { apiFetch } from "./api";

// ✅ hit your Spring endpoints
const LOGIN_URL = "/api/auth/login";
const REGISTER_URL = "/api/auth/register";

// Prefer the backend-provided name; fall back to entered fields
const pickName = (data, loginFields, signupFields) =>
  (data?.name ||
    data?.username ||
    loginFields?.username ||
    signupFields?.username ||
    "").trim();

function LoginSignup() {
  const [isLogin, setIsLogin] = useState(true);
  const [headingVisible, setHeadingVisible] = useState(false);
  const [loginFields, setLoginFields] = useState({ username: "", password: "" });
  const [signupFields, setSignupFields] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/app";

  useEffect(() => {
    const authStatus = sessionStorage.getItem("auth") === "1";
    setIsAuthenticated(authStatus);
    const t = setTimeout(() => setHeadingVisible(true), 300);
    return () => clearTimeout(t);
  }, []);

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleInputChange = (e, formType) => {
    const { name, value } = e.target;
    setErrors({});
    setMessage("");
    if (formType === "login") {
      setLoginFields((prev) => ({ ...prev, [name]: value }));
    } else {
      setSignupFields((prev) => ({ ...prev, [name]: value }));
    }
  };

  // API wrappers (no more generic /login-signup action switching)
  const postLogin = (payload) => apiFetch(LOGIN_URL, { method: "POST", body: payload });
  const postRegister = (payload) => apiFetch(REGISTER_URL, { method: "POST", body: payload });

  // Persist auth flags and stash name for MainApp greeting
  const persistAuth = (data) => {
    const ok =
      data &&
      (data.ok === true ||
        data.success === true ||
        data.status === "ok" ||
        data.authenticated === true ||
        !!data.token ||
        (!data.error && (data.username || data.email)));

    if (!ok) return false;

    sessionStorage.setItem("auth", "1");
    setIsAuthenticated(true);

    if (data?.isAdmin) sessionStorage.setItem("contest_admin_session", "1");
    else sessionStorage.removeItem("contest_admin_session");

    const displayName = pickName(data, loginFields, signupFields);
    if (displayName) localStorage.setItem("user_name", displayName);

    return true;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    const errs = {};
    if (!loginFields.username.trim()) errs.username = "Username is required";
    if (!loginFields.password) errs.password = "Password is required";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      setLoading(true);
      setMessage("");

      const data = await postLogin({
        username: loginFields.username,
        password: loginFields.password,
      });

      const ok = persistAuth(data);

      if (ok) {
        const name = pickName(data, loginFields, signupFields);
        setMessage(`✅ ${data?.message || "Login successful"} — welcome, ${name || loginFields.username}!`);
        setTimeout(() => {
          // pass name forward so MainApp can greet with Speech Synthesis
          navigate(from, { replace: true, state: { name } });
        }, 1000);
      } else {
        sessionStorage.removeItem("auth");
        sessionStorage.removeItem("contest_admin_session");
        setIsAuthenticated(false);
        setMessage(`❌ ${data?.message || "Login failed"}`);
      }
    } catch (err) {
      sessionStorage.removeItem("auth");
      sessionStorage.removeItem("contest_admin_session");
      setIsAuthenticated(false);
      setMessage(`❌ ${err?.message || "Login failed"}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    const errs = {};
    if (!signupFields.username.trim()) errs.username = "Username is required";
    if (!signupFields.email.trim()) errs.email = "Email is required";
    else if (!validateEmail(signupFields.email)) errs.email = "Enter a valid email";
    if (!signupFields.password || signupFields.password.length < 6) errs.password = "Password must be at least 6 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      setLoading(true);
      setMessage("");

      const data = await postRegister({
        username: signupFields.username,
        email: signupFields.email,
        password: signupFields.password,
      });

      const name = pickName(data, loginFields, signupFields);
      if (name) localStorage.setItem("user_name", name);

      setMessage(`✅ ${data?.message || "Signup successful"}. You can now log in as ${name || signupFields.username}.`);

      setIsLogin(true);
      setLoginFields({ username: signupFields.username, password: "" });
      setSignupFields({ username: "", email: "", password: "" });
    } catch (err) {
      setMessage(`❌ ${err?.message || "Signup failed"}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleForm = () => {
    setErrors({});
    setMessage("");
    setIsLogin(!isLogin);
  };

  const logoLink = isAuthenticated ? "/app" : "/";

  return (
    <div className="space-bg-wrapper">
      {/* Background Image */}
      <img
        src="/freda.jpeg"
        alt="Cosmic background"
        className="space-bg"
        onError={(e) => {
          e.target.style.display = "none";
          const overlay = document.querySelector(".space-overlay");
          if (overlay) overlay.style.background = "#050a1e";
        }}
      />
      <div className="space-overlay"></div>

      {/* Cosmic Particles Effect */}
      <div className="space-particles"></div>

      {/* Home Logo with conditional routing */}
      <Link to={logoLink} className="home-logo-link" title={isAuthenticated ? "Go to App" : "Go to Home"}>
        <img src="/astronaut.png" alt={isAuthenticated ? "App" : "Home"} className="home-logo" />
      </Link>

      <h1 className={`login-heading ${headingVisible ? "show" : ""}`}>WELCOME TO COSMEX</h1>

      <div className={`login-signup-container ${headingVisible ? "show" : ""}`}>
        <div className="form-container">
          <div className={`form-slider ${isLogin ? "slide-login" : "slide-signup"}`}>
            {/* Login Form */}
            <form className="form login-form" autoComplete="off" onSubmit={handleLogin}>
              <h2>Login</h2>

              <div className="form-input-group">
                <input
                  type="text"
                  name="username"
                  placeholder="Username"
                  autoComplete="username"
                  value={loginFields.username}
                  onChange={(e) => handleInputChange(e, "login")}
                  disabled={loading}
                />
                {errors.username && isLogin && <div className="error-msg">{errors.username}</div>}
              </div>

              <div className="form-input-group">
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  autoComplete="current-password"
                  value={loginFields.password}
                  onChange={(e) => handleInputChange(e, "login")}
                  disabled={loading}
                />
                {errors.password && isLogin && <div className="error-msg">{errors.password}</div>}
              </div>

              <button type="submit" disabled={loading} className={loading ? "loading" : ""}>
                {loading ? "🔄 Logging in..." : "🚀 Login"}
              </button>

              <p>
                Don't have an account?{" "}
                <span className="switch-link" onClick={toggleForm}>
                  Sign Up
                </span>
              </p>

              {isLogin && message && <div className="info-msg">{message}</div>}
            </form>

            {/* Signup Form */}
            <form className="form signup-form" autoComplete="off" onSubmit={handleSignup}>
              <h2>Sign Up</h2>

              <div className="form-input-group">
                <input
                  type="text"
                  name="username"
                  placeholder="Username"
                  autoComplete="username"
                  value={signupFields.username}
                  onChange={(e) => handleInputChange(e, "signup")}
                  disabled={loading}
                />
                {errors.username && !isLogin && <div className="error-msg">{errors.username}</div>}
              </div>

              <div className="form-input-group">
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  autoComplete="email"
                  value={signupFields.email}
                  onChange={(e) => handleInputChange(e, "signup")}
                  disabled={loading}
                />
                {errors.email && !isLogin && <div className="error-msg">{errors.email}</div>}
              </div>

              <div className="form-input-group">
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  autoComplete="new-password"
                  value={signupFields.password}
                  onChange={(e) => handleInputChange(e, "signup")}
                  disabled={loading}
                />
                {errors.password && !isLogin && <div className="error-msg">{errors.password}</div>}
              </div>

              <button type="submit" disabled={loading} className={loading ? "loading" : ""}>
                {loading ? "🔄 Creating account..." : "⭐ Sign Up"}
              </button>

              <p>
                Already have an account?{" "}
                <span className="switch-link" onClick={toggleForm}>
                  Login
                </span>
              </p>

              {!isLogin && message && <div className="info-msg">{message}</div>}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginSignup;
