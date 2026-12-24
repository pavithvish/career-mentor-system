import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";


import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn
} from "lucide-react";

import "./Login.css";


function Login() {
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
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      /*
       * FastAPI OAuth2PasswordRequestForm
       * requires URL encoded form data.
       */

      const formData = new URLSearchParams();

      formData.append("username", email.trim());
      formData.append("password", password);

      const response = await fetch(
        "https://career-mentor-system.onrender.com/auth/login",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/x-www-form-urlencoded"
          },

          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Invalid email or password."
        );
      }

      /*
       * Save JWT token
       */

      localStorage.setItem(
        "access_token",
        data.access_token
      );


      /*
       * Get student_id from JWT
       *
       * Your backend creates the token using:
       *
       * {
       *   "sub": student.email,
       *   "student_id": student.student_id
       * }
       */

      try {
        const tokenParts =
          data.access_token.split(".");

        const payload = JSON.parse(
          atob(
            tokenParts[1]
              .replace(/-/g, "+")
              .replace(/_/g, "/")
          )
        );

        if (payload.student_id) {
          localStorage.setItem(
            "student_id",
            String(payload.student_id)
          );
        }

      } catch (decodeError) {

        console.error(
          "Could not decode student information:",
          decodeError
        );
      }


      /*
       * Login successful
       */

      navigate("/dashboard");

    } catch (err) {

      console.error(
        "Login error:",
        err
      );

      setError(
        err.message ||
        "Unable to login. Please try again."
      );

    } finally {

      setLoading(false);
    }
  };


  return (
    <div className="login-page">


      {/* =====================================================
          BACKGROUND
          ===================================================== */}

      <div className="login-background">


        {/* Soft glow */}

        <div className="login-glow glow-one"></div>

        <div className="login-glow glow-two"></div>


        {/* =================================================
            3D DECORATIVE SHAPES
            ================================================= */}

        <div className="shape shape-one"></div>

        <div className="shape shape-two"></div>

        <div className="shape shape-three"></div>

        <div className="shape shape-four"></div>

        <div className="shape shape-five"></div>

        <div className="shape shape-six"></div>


        {/* Floating small particles */}

        <div className="particle particle-one"></div>

        <div className="particle particle-two"></div>

        <div className="particle particle-three"></div>

        <div className="particle particle-four"></div>

      </div>


      {/* =====================================================
          MAIN CONTAINER
          ===================================================== */}

      <div className="login-container">


        {/* =================================================
            CMS BRANDING
            ================================================= */}

        <div className="login-brand">

          <div className="login-logos">
            <img
              src="/cms-logo.png"
              alt="Career Mentor System"
              className="cms-logo"
            />

            <img
              src="/FK-logo.png"
              alt="Faculty of Computing, Universiti Malaysia Pahang Al-Sultan Abdullah"
              className="fk-logo"
            />
          </div>

          <p className="login-tagline">
            Discover your strengths. Find the career
            path that's right for you.
          </p>

        </div>


        {/* =================================================
            LOGIN CARD
            ================================================= */}

        <div className="login-card">


          {/* =================================================
              HEADER
              ================================================= */}

          <div className="login-header">

            <div className="login-header-text">

              <h2>
                Welcome Back
              </h2>

              <p>
                Login to continue your career journey
              </p>

            </div>

          </div>


          {/* =================================================
              ERROR
              ================================================= */}

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}


          {/* =================================================
              FORM
              ================================================= */}

          <form
            className="login-form"
            onSubmit={handleLogin}
          >


            {/* =================================================
                EMAIL
                ================================================= */}

            <div className="form-group">

              <label htmlFor="email">
                Email Address
              </label>

              <div className="input-wrapper">

                <Mail
                  className="input-icon"
                  size={21}
                />

                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  disabled={loading}
                  autoComplete="email"
                />

              </div>

            </div>


            {/* =================================================
                PASSWORD
                ================================================= */}

            <div className="form-group password-group">

              <label htmlFor="password">
                Password
              </label>

              <div className="input-wrapper">

                <Lock
                  className="input-icon"
                  size={21}
                />

                <input
                  id="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  disabled={loading}
                  autoComplete="current-password"
                />


                {/* Password visibility */}

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }
                  disabled={loading}
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >

                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}

                </button>

              </div>


              {/* =================================================
                  FORGOT PASSWORD
                  ================================================= */}

              <div className="forgot-password-row">

                <button
  type="button"
  className="forgot-password"
  onClick={() => navigate("/forgot-password")}
>
  Forgot Password?
</button>

              </div>

            </div>


            {/* =================================================
                LOGIN BUTTON
                ================================================= */}

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >

              {loading ? (

                <>
                  <span className="loading-spinner"></span>

                  Logging in...
                </>

              ) : (

                <>
                  <LogIn size={20} />

                  Login
                </>

              )}

            </button>

          </form>


          {/* =================================================
              REGISTER
              ================================================= */}

          <div className="register-section">

            <p>
              Don't have an account?
            </p>

            <Link
              to="/register"
              className="register-link"
            >
              Register here
            </Link>

          </div>


<div className="admin-access">
  <span>Are you an administrator?</span>
  <Link to="/admin-login" className="admin-access-link">
    Administrator Login
    <span aria-hidden="true"> →</span>
  </Link>
</div>

        </div>

      </div>

    </div>
  );
}

export default Login;