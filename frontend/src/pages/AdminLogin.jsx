
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck
} from "lucide-react";

import "./Login.css";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your admin email and password.");
      return;
    }

    setLoading(true);

    try {
      // Admin login uses OAuth2 form data.
      const formData = new URLSearchParams();
      formData.append("username", email.trim());
      formData.append("password", password);

      const response = await fetch(
        "https://career-mentor-system.onrender.com/admins/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Invalid admin email or password."
        );
      }

      if (!data.access_token) {
        throw new Error("The server did not return an access token.");
      }

      // Verify the token before saving the Admin session.
      const verifyResponse = await fetch(
        "https://career-mentor-system.onrender.com/admins/me",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${data.access_token}`
          }
        }
      );

      if (!verifyResponse.ok) {
        throw new Error(
          "Admin authentication could not be verified. Please log in again."
        );
      }

      const admin = await verifyResponse.json();

      // Keep Admin authentication separate from Student authentication.
      localStorage.setItem(
        "admin_access_token",
        data.access_token
      );

      localStorage.setItem(
        "admin_id",
        String(admin.admin_id)
      );

      navigate("/admin");
    } catch (err) {
      console.error("Admin login error:", err);

      setError(
        err.message || "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-background">
        <div className="login-glow glow-one"></div>
        <div className="login-glow glow-two"></div>

        <div className="shape shape-one"></div>
        <div className="shape shape-two"></div>
        <div className="shape shape-three"></div>
        <div className="shape shape-four"></div>
        <div className="shape shape-five"></div>
        <div className="shape shape-six"></div>

        <div className="particle particle-one"></div>
        <div className="particle particle-two"></div>
        <div className="particle particle-three"></div>
        <div className="particle particle-four"></div>
      </div>

      <div className="login-container">
       <div className="login-brand">
  <div className="login-logos">
    <img
      src="/cms-logo.png"
      alt="Career Mentor System"
      className="cms-logo"
    />

    <img
      src="/FK-logo.png"
      alt="Faculty of Computing"
      className="fk-logo"
    />
  </div>

  <p className="login-tagline">
    Career Mentor System
    <br />
    Administrator Portal
  </p>
</div>
        <div className="login-card">
          <div className="login-header">
            <div className="login-header-text">
              <h2>Admin Login</h2>
              <p>Sign in to manage the CMS platform</p>
            </div>
          </div>

          <div className="admin-login-badge">
            <ShieldCheck size={17} />
            <span>Authorized Administrator</span>
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <form className="login-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="admin-email">Admin Email</label>

              <div className="input-wrapper">
                <Mail className="input-icon" size={21} />

                <input
                  id="admin-email"
                  type="email"
                  placeholder="Enter admin email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="form-group password-group">
              <label htmlFor="admin-password">Password</label>

              <div className="input-wrapper">
                <Lock className="input-icon" size={21} />

                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  disabled={loading}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="loading-spinner"></span>
                  Verifying Admin...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Sign In as Admin
                </>
              )}
            </button>
          </form>

          <div className="register-section">
            <p>Are you a student?</p>

            <Link to="/login" className="register-link">
              Return to Student Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
