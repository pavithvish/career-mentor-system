import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Mail,
  Send,
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";

import "./ForgotPassword.css";


function ForgotPassword() {

  const navigate = useNavigate();

  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");


  // =========================================================
  // SEND RESET LINK
  // =========================================================

  const handleSubmit = async (event) => {

    event.preventDefault();

    setError("");
    setSuccess("");


    // ---------------------------------------------------------
    // BASIC VALIDATION
    // ---------------------------------------------------------

    if (!email.trim()) {

      setError(
        "Please enter your registered email address."
      );

      return;
    }


    setLoading(true);


    try {

      const response = await fetch(
        "https://career-mentor-system.onrender.com/auth/forgot-password",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email: email.trim()
          })
        }
      );


      const data = await response.json();


      // -------------------------------------------------------
      // ERROR RESPONSE
      // -------------------------------------------------------

      if (!response.ok) {

        setError(
          data.detail ||
          "Unable to send the password reset link."
        );

        return;
      }


      // -------------------------------------------------------
      // SUCCESS
      // -------------------------------------------------------

      setSuccess(
        "A password reset link has been sent to your email address. Please check your inbox."
      );


    } catch (error) {

      console.error(
        "Forgot password error:",
        error
      );

      setError(
        "Unable to connect to the server. Please try again."
      );

    } finally {

      setLoading(false);

    }

  };


  // =========================================================
  // RENDER
  // =========================================================

  return (

    <div className="forgot-password-page">


      {/* =====================================================
          ANIMATED BACKGROUND
          ===================================================== */}

      <div className="forgot-bg">

        {/* LARGE TOP LEFT CIRCLE */}
        <div className="forgot-shape forgot-circle-one"></div>

        {/* LARGE BOTTOM LEFT CIRCLE */}
        <div className="forgot-shape forgot-circle-two"></div>

        {/* TOP RIGHT CIRCLE */}
        <div className="forgot-shape forgot-circle-three"></div>

        {/* BOTTOM RIGHT BLOB */}
        <div className="forgot-shape forgot-blob-one"></div>

        {/* CENTER GLOW */}
        <div className="forgot-glow forgot-glow-one"></div>

        {/* SECOND GLOW */}
        <div className="forgot-glow forgot-glow-two"></div>

        {/* FLOATING CIRCLES */}
        <div className="forgot-floating-circle floating-one"></div>

        <div className="forgot-floating-circle floating-two"></div>

        <div className="forgot-floating-circle floating-three"></div>

        <div className="forgot-floating-circle floating-four"></div>


        {/* TOP LEFT DOTS */}

        <div className="forgot-dots forgot-dots-left">

          {Array.from({ length: 25 }).map(
            (_, index) => (
              <span key={index}></span>
            )
          )}

        </div>


        {/* TOP RIGHT DOTS */}

        <div className="forgot-dots forgot-dots-right">

          {Array.from({ length: 25 }).map(
            (_, index) => (
              <span key={index}></span>
            )
          )}

        </div>


        {/* DECORATIVE CURVES */}

        <div className="forgot-curve forgot-curve-one"></div>

        <div className="forgot-curve forgot-curve-two"></div>

      </div>


      {/* =====================================================
          MAIN CONTENT
          ===================================================== */}

      <main className="forgot-password-container">


        {/* ===================================================
            CARD
            =================================================== */}

        <div className="forgot-password-card">


          {/* =================================================
              BACK TO LOGIN
              ================================================= */}

          <button
            type="button"
            className="forgot-back-button"
            onClick={() => navigate("/")}
          >

            <ArrowLeft size={19} />

            <span>
              Back to Login
            </span>

          </button>


          {/* =================================================
              ICON
              ================================================= */}

          <div className="forgot-icon-box">

            <Mail size={31} />

          </div>


          {/* =================================================
              HEADING
              ================================================= */}

          <div className="forgot-heading">

            <h1>
              Forgot Password?
            </h1>

            <p>
              Enter your registered email address and we'll
              send you a link to reset your password.
            </p>

          </div>


          {/* =================================================
              FORM
              ================================================= */}

          <form
            className="forgot-password-form"
            onSubmit={handleSubmit}
          >


            {/* ===============================================
                EMAIL LABEL
                =============================================== */}

            <label htmlFor="forgot-email">

              Email Address

            </label>


            {/* ===============================================
                EMAIL INPUT
                =============================================== */}

            <div
              className={`forgot-input-wrapper ${
                error ? "has-error" : ""
              } ${
                success ? "has-success" : ""
              }`}
            >

              <Mail
                size={21}
                className="forgot-input-icon"
              />

              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                placeholder="Enter your email"
                autoComplete="email"
                disabled={loading}
              />

            </div>


            {/* ===============================================
                ERROR MESSAGE
                =============================================== */}

            {error && (

              <div className="forgot-message forgot-error">

                <AlertCircle size={18} />

                <span>
                  {error}
                </span>

              </div>

            )}


            {/* ===============================================
                SUCCESS MESSAGE
                =============================================== */}

            {success && (

              <div className="forgot-message forgot-success">

                <CheckCircle size={18} />

                <span>
                  {success}
                </span>

              </div>

            )}


            {/* ===============================================
                SEND BUTTON
                =============================================== */}

            <button
              type="submit"
              className="forgot-submit-button"
              disabled={loading}
            >

              {loading ? (

                <>
                  <Loader2
                    size={20}
                    className="forgot-spinner"
                  />

                  <span>
                    Sending...
                  </span>
                </>

              ) : (

                <>
                  <Send size={20} />

                  <span>
                    Send Reset Link
                  </span>
                </>

              )}

            </button>


          </form>


          {/* =================================================
              BOTTOM LOGIN
              ================================================= */}
<div className="forgot-login-section">

    <span></span>

    <span></span>

    <button
      type="button"
      className="forgot-login-link"
      onClick={() => navigate("/")}
    >
    </button>

</div>


        </div>

      </main>

    </div>

  );

}


export default ForgotPassword;