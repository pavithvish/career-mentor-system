import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  User,
  CreditCard,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  CalendarDays,
  UserPlus,
  CheckCircle
} from "lucide-react";

import "./Register.css";


function Register() {

  const navigate = useNavigate();


  // =========================================================
  // FORM DATA
  // =========================================================

  const [formData, setFormData] = useState({
    full_name: "",
    matric_no: "",
    email: "",
    password: "",
    confirm_password: "",
    programme: "",
    year_of_study: ""
  });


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
  // HANDLE INPUT
  // =========================================================

  const handleChange = (e) => {

    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");
  };


  // =========================================================
  // HANDLE REGISTER
  // =========================================================

  const handleRegister = async (e) => {

    e.preventDefault();

    setError("");


    // ---------------------------------------------------------
    // Basic validation
    // ---------------------------------------------------------

    if (
      !formData.full_name.trim() ||
      !formData.matric_no.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.confirm_password ||
      !formData.programme.trim() ||
      !formData.year_of_study
    ) {

      setError(
        "Please complete all required fields."
      );

      return;
    }


    // ---------------------------------------------------------
    // Password validation
    // ---------------------------------------------------------

    if (
      formData.password !==
      formData.confirm_password
    ) {

      setError(
        "Passwords do not match."
      );

      return;
    }


    // ---------------------------------------------------------
    // Password length
    // ---------------------------------------------------------

    if (formData.password.length < 6) {

      setError(
        "Password must be at least 6 characters."
      );

      return;
    }


    setLoading(true);


    try {

      // -------------------------------------------------------
      // Prepare registration data
      //
      // StudentCreate requires:
      // full_name
      // matric_no
      // email
      // password
      // programme
      // year_of_study
      // status
      // -------------------------------------------------------

      const registrationData = {

        full_name:
          formData.full_name.trim(),

        matric_no:
          formData.matric_no.trim(),

        email:
          formData.email.trim(),

        password:
          formData.password,

        programme:
          formData.programme.trim(),

        year_of_study:
          Number(formData.year_of_study),

        // Status is assigned automatically
        status: "Active"
      };


      // -------------------------------------------------------
      // Send to FastAPI
      // -------------------------------------------------------

      const response = await fetch(
        "https://career-mentor-system.onrender.com/auth/register",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json"
          },

          body: JSON.stringify(
            registrationData
          )
        }
      );


      const data = await response.json();


      // -------------------------------------------------------
      // Registration failed
      // -------------------------------------------------------

      if (!response.ok) {

        let errorMessage =
          "Registration failed. Please try again.";


        if (typeof data.detail === "string") {

          errorMessage =
            data.detail;

        } else if (
          Array.isArray(data.detail)
        ) {

          errorMessage =
            data.detail
              .map(
                (item) =>
                  item.msg
              )
              .join(", ");
        }


        throw new Error(
          errorMessage
        );
      }


      // -------------------------------------------------------
      // Registration successful
      // -------------------------------------------------------

      setSuccess(true);


      /*
       * Give the user a short success message,
       * then return to Login.
       */

      setTimeout(() => {

        navigate("/");

      }, 1800);


    } catch (err) {

      console.error(
        "Registration error:",
        err
      );

      setError(
        err.message ||
        "Unable to register. Please try again."
      );

    } finally {

      setLoading(false);
    }
  };


  // =========================================================
  // PAGE
  // =========================================================

  return (

    <div className="register-page">


      {/* =====================================================
          BACKGROUND
          ===================================================== */}

      <div className="register-background">


        {/* Soft glow */}

        <div className="register-glow register-glow-one"></div>

        <div className="register-glow register-glow-two"></div>


        {/* 3D shapes */}

        <div className="register-shape register-shape-one"></div>

        <div className="register-shape register-shape-two"></div>

        <div className="register-shape register-shape-three"></div>

        <div className="register-shape register-shape-four"></div>

        <div className="register-shape register-shape-five"></div>

        <div className="register-shape register-shape-six"></div>


        {/* Particles */}

        <div className="register-particle register-particle-one"></div>

        <div className="register-particle register-particle-two"></div>

        <div className="register-particle register-particle-three"></div>

        <div className="register-particle register-particle-four"></div>

      </div>


      {/* =====================================================
          MAIN CONTAINER
          ===================================================== */}

      <div className="register-container">


        {/* ===================================================
            BRAND
            =================================================== */}

        <div className="register-brand">

          <img
            src="/cms-logo.png"
            alt="Career Mentor System"
            className="register-logo"
          />

          <p>
            Begin your career journey with
            Career Mentor System
          </p>

        </div>


        {/* ===================================================
            REGISTER CARD
            =================================================== */}

        <div className="register-card">


          {/* =================================================
              HEADER
              ================================================= */}

          <div className="register-header">

            <div className="register-header-icon">

              <UserPlus size={28} />

            </div>


            <div>

              <h1>
                Create Account
              </h1>

              <p>
                Register as a student to get started
              </p>

            </div>

          </div>


          {/* =================================================
              SUCCESS MESSAGE
              ================================================= */}

          {success && (

            <div className="register-success">

              <CheckCircle size={22} />

              <div>

                <strong>
                  Registration successful!
                </strong>

                <span>
                  Redirecting you to login...
                </span>

              </div>

            </div>

          )}


          {/* =================================================
              ERROR MESSAGE
              ================================================= */}

          {error && !success && (

            <div className="register-error">

              {error}

            </div>

          )}


          {/* =================================================
              FORM
              ================================================= */}

          {!success && (

            <form
              className="register-form"
              onSubmit={handleRegister}
            >


              {/* =================================================
                  FULL NAME
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="full_name">
                  Full Name
                </label>

                <div className="register-input-wrapper">

                  <User
                    className="register-input-icon"
                    size={20}
                  />

                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.full_name}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="name"
                  />

                </div>

              </div>


              {/* =================================================
                  MATRIC NUMBER
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="matric_no">
                  Matric Number
                </label>

                <div className="register-input-wrapper">

                  <CreditCard
                    className="register-input-icon"
                    size={20}
                  />

                  <input
                    id="matric_no"
                    name="matric_no"
                    type="text"
                    placeholder="e.g. CB22001"
                    value={formData.matric_no}
                    onChange={handleChange}
                    disabled={loading}
                  />

                </div>

              </div>


              {/* =================================================
                  EMAIL
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="email">
                  Email Address
                </label>

                <div className="register-input-wrapper">

                  <Mail
                    className="register-input-icon"
                    size={20}
                  />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="email"
                  />

                </div>

              </div>


              {/* =================================================
                  PROGRAMME
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="programme">
                  Programme
                </label>

                <div className="register-input-wrapper">

                  <GraduationCap
                    className="register-input-icon"
                    size={20}
                  />

                  <input
                    id="programme"
                    name="programme"
                    type="text"
                    placeholder="e.g. Computer Systems and Networking"
                    value={formData.programme}
                    onChange={handleChange}
                    disabled={loading}
                  />

                </div>

              </div>


              {/* =================================================
                  YEAR OF STUDY
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="year_of_study">
                  Year of Study
                </label>

                <div className="register-input-wrapper">

                  <CalendarDays
                    className="register-input-icon"
                    size={20}
                  />

                  <select
                    id="year_of_study"
                    name="year_of_study"
                    value={formData.year_of_study}
                    onChange={handleChange}
                    disabled={loading}
                  >

                    <option value="">
                      Select your year
                    </option>

                    <option value="1">
                      Year 1
                    </option>

                    <option value="2">
                      Year 2
                    </option>

                    <option value="3">
                      Year 3
                    </option>

                    <option value="4">
                      Year 4
                    </option>

                  </select>

                </div>

              </div>


              {/* =================================================
                  PASSWORD
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="password">
                  Password
                </label>

                <div className="register-input-wrapper">

                  <Lock
                    className="register-input-icon"
                    size={20}
                  />

                  <input
                    id="password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowPassword(
                        !showPassword
                      )
                    }
                    disabled={loading}
                  >

                    {showPassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}

                  </button>

                </div>

              </div>


              {/* =================================================
                  CONFIRM PASSWORD
                  ================================================= */}

              <div className="register-form-group">

                <label htmlFor="confirm_password">
                  Confirm Password
                </label>

                <div className="register-input-wrapper">

                  <Lock
                    className="register-input-icon"
                    size={20}
                  />

                  <input
                    id="confirm_password"
                    name="confirm_password"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Confirm your password"
                    value={
                      formData.confirm_password
                    }
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                    disabled={loading}
                  >

                    {showConfirmPassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}

                  </button>

                </div>

              </div>


              {/* =================================================
                  REGISTER BUTTON
                  ================================================= */}

              <button
                type="submit"
                className="register-button"
                disabled={loading}
              >

                {loading ? (

                  <>
                    <span className="register-spinner"></span>

                    Creating Account...
                  </>

                ) : (

                  <>
                    <UserPlus size={20} />

                    Create Account
                  </>

                )}

              </button>


            </form>

          )}


          {/* =================================================
              LOGIN LINK
              ================================================= */}

          {!success && (

            <div className="login-link-section">

              <p>
                Already have an account?
              </p>

              <Link
                to="/"
                className="login-link"
              >
                Login here
              </Link>

            </div>

          )}


        </div>

      </div>

    </div>
  );
}


export default Register;