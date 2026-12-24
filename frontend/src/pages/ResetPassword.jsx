import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle
} from "lucide-react";

import "./ResetPassword.css";


function ResetPassword() {

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);


  // =========================================================
  // RESET PASSWORD
  // =========================================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");

    // ---------------------------------------------------------
    // CHECK TOKEN
    // ---------------------------------------------------------

    if (!token) {

      setError(
        "This password reset link is invalid or has expired."
      );

      return;
    }


    // ---------------------------------------------------------
    // CHECK PASSWORD
    // ---------------------------------------------------------

    if (!password || !confirmPassword) {

      setError(
        "Please enter and confirm your new password."
      );

      return;
    }


    // ---------------------------------------------------------
    // MINIMUM PASSWORD LENGTH
    // ---------------------------------------------------------

    if (password.length < 8) {

      setError(
        "Password must be at least 8 characters."
      );

      return;
    }


    // ---------------------------------------------------------
    // CONFIRM PASSWORD
    // ---------------------------------------------------------

    if (password !== confirmPassword) {

      setError(
        "Passwords do not match."
      );

      return;
    }


    setLoading(true);


    try {

      const response = await fetch(
        "https://career-mentor-system.onrender.com/auth/reset-password",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            token: token,
            new_password: password
          })
        }
      );


      const data = await response.json();


      // -------------------------------------------------------
      // BACKEND ERROR
      // -------------------------------------------------------

      if (!response.ok) {

        throw new Error(
          data.detail ||
          "Unable to reset password."
        );

      }


      // -------------------------------------------------------
      // SUCCESS
      // -------------------------------------------------------

      setSuccess(true);


    } catch (error) {

      console.error(
        "Reset password error:",
        error
      );

      setError(
        error.message ||
        "Unable to reset password."
      );


    } finally {

      setLoading(false);

    }

  };


  return (

    <div className="reset-password-page">


      {/* =====================================================
          ANIMATED BACKGROUND
          ===================================================== */}

      <div className="reset-background">


        {/* LARGE TOP RIGHT WAVES */}

        <div className="reset-wave reset-wave-one"></div>

        <div className="reset-wave reset-wave-two"></div>


        {/* LARGE BOTTOM LEFT WAVES */}

        <div className="reset-wave reset-wave-three"></div>

        <div className="reset-wave reset-wave-four"></div>


        {/* FLOATING CIRCLES */}

        <div className="reset-circle reset-circle-one"></div>

        <div className="reset-circle reset-circle-two"></div>

        <div className="reset-circle reset-circle-three"></div>

        <div className="reset-circle reset-circle-four"></div>


        {/* OUTLINE CIRCLES */}

        <div className="reset-outline-circle reset-outline-one"></div>

        <div className="reset-outline-circle reset-outline-two"></div>


        {/* DOT PATTERN TOP LEFT */}

        <div className="reset-dots reset-dots-left">

          {Array.from({ length: 25 }).map(
            (_, index) => (
              <span key={index}></span>
            )
          )}

        </div>


        {/* DOT PATTERN BOTTOM RIGHT */}

        <div className="reset-dots reset-dots-right">

          {Array.from({ length: 25 }).map(
            (_, index) => (
              <span key={index}></span>
            )
          )}

        </div>


        {/* DECORATIVE CURVES */}

        <div className="reset-curve reset-curve-one"></div>

        <div className="reset-curve reset-curve-two"></div>


        {/* SOFT GLOW */}

        <div className="reset-glow reset-glow-one"></div>

        <div className="reset-glow reset-glow-two"></div>

      </div>


      {/* =====================================================
          MAIN CARD
          ===================================================== */}

      <div className="reset-password-card">


        {!success ? (

          <>


            {/* =================================================
                ICON
                ================================================= */}

            <div className="reset-password-icon">

              <Lock size={30} />

            </div>


            {/* =================================================
                HEADER
                ================================================= */}

            <div className="reset-password-header">

              <h1>
                Create New Password
              </h1>

              <p>
                Enter a new password for your
                Career Management System account.
              </p>

            </div>


            {/* =================================================
                ERROR
                ================================================= */}

            {error && (

              <div className="reset-error">

                <AlertCircle size={17} />

                <span>
                  {error}
                </span>

              </div>

            )}


            {/* =================================================
                FORM
                ================================================= */}

            <form
              className="reset-password-form"
              onSubmit={handleSubmit}
            >


              {/* =================================================
                  NEW PASSWORD
                  ================================================= */}

              <div className="reset-form-group">

                <label htmlFor="new-password">
                  New Password
                </label>


                <div className="reset-input-wrapper">

                  <Lock size={19} />


                  <input
                    id="new-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    disabled={loading}
                    autoComplete="new-password"
                  />


                  <button
                    type="button"
                    className="reset-password-toggle"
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
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}

                  </button>

                </div>

              </div>


              {/* =================================================
                  CONFIRM PASSWORD
                  ================================================= */}

              <div className="reset-form-group">

                <label htmlFor="confirm-password">
                  Confirm New Password
                </label>


                <div
                  className={`reset-input-wrapper ${
                    confirmPassword &&
                    password === confirmPassword
                      ? "password-match"
                      : ""
                  } ${
                    confirmPassword &&
                    password !== confirmPassword
                      ? "password-mismatch"
                      : ""
                  }`}
                >

                  <Lock size={19} />


                  <input
                    id="confirm-password"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(
                        e.target.value
                      );
                      setError("");
                    }}
                    disabled={loading}
                    autoComplete="new-password"
                  />


                  <button
                    type="button"
                    className="reset-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                    disabled={loading}
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >

                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}

                  </button>

                </div>

              </div>


              {/* =================================================
                  PASSWORD REQUIREMENT
                  ================================================= */}

              <p className="reset-password-hint">

                Password must contain at least
                8 characters.

              </p>


              {/* =================================================
                  SUBMIT BUTTON
                  ================================================= */}

              <button
                type="submit"
                className="reset-submit-button"
                disabled={loading}
              >

                {loading ? (

                  <>

                    <span className="reset-spinner"></span>

                    <span>
                      Updating Password...
                    </span>

                  </>

                ) : (

                  <>

                    <Lock size={18} />

                    <span>
                      Reset Password
                    </span>

                  </>

                )}

              </button>


            </form>

          </>

        ) : (

          /* ===================================================
             SUCCESS
             =================================================== */

          <div className="reset-success">


            <div className="success-icon-wrapper">

              <CheckCircle size={58} />

            </div>


            <h1>
              Password Changed!
            </h1>


            <p>
              Your password has been successfully
              updated.
            </p>


            <p>
              You can now login using your new password.
            </p>


            <button
              type="button"
              onClick={() => navigate("/")}
              className="reset-login-button"
            >

              Go to Login

            </button>


          </div>

        )}

      </div>

    </div>

  );

}


export default ResetPassword;