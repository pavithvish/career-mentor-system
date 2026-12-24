import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Send,
  ShieldCheck,
  CheckCircle,
  Settings as SettingsIcon,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import "./Settings.css";


const API_BASE_URL = "https://career-mentor-system.onrender.com";


function Settings() {

  const navigate = useNavigate();


  // ============================================================
  // ACCOUNT DATA
  // ============================================================

  const [phoneNumber, setPhoneNumber] = useState("");
  const [gender, setGender] = useState("");
  const [currentEmail, setCurrentEmail] = useState("");


  // ============================================================
  // EMAIL CHANGE
  // ============================================================

  const [newEmail, setNewEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [showOtpBox, setShowOtpBox] = useState(false);

  const [emailLoading, setEmailLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);


  // ============================================================
  // PASSWORD
  // ============================================================

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordLoading, setPasswordLoading] = useState(false);


  // ============================================================
  // GENERAL
  // ============================================================

  const [loading, setLoading] = useState(true);


  // ============================================================
  // AUTH HEADER
  // ============================================================

  const getAuthHeaders = () => {

    const token =
      localStorage.getItem("access_token") ||
      localStorage.getItem("token");

    return {
      "Content-Type": "application/json",
      ...(token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {}),
    };
  };


  // ============================================================
  // LOAD SETTINGS
  // ============================================================

  useEffect(() => {

    loadSettings();

  }, []);


  const loadSettings = async () => {

    try {

      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/settings/me`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );


      if (!response.ok) {

        if (response.status === 401) {

          alert("Your session has expired. Please login again.");

          navigate("/login");

          return;
        }

        throw new Error("Unable to load settings.");
      }


      const data = await response.json();


      setPhoneNumber(data.phone_number || "");
      setGender(data.gender || "");
      setCurrentEmail(data.email || "");


    } catch (error) {

      console.error("Settings loading error:", error);

      alert("Unable to load account settings.");

    } finally {

      setLoading(false);

    }

  };


  // ============================================================
  // UPDATE PHONE
  // ============================================================

  const handlePhoneUpdate = async () => {

    if (!phoneNumber.trim()) {

      alert("Please enter your phone number.");

      return;
    }


    try {

      const response = await fetch(
        `${API_BASE_URL}/settings/phone`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            phone_number: phoneNumber.trim(),
          }),
        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.detail || "Unable to update phone number."
        );
      }


      setPhoneNumber(data.phone_number || phoneNumber);

      alert("Phone number updated successfully.");


    } catch (error) {

      console.error(error);

      alert(error.message);

    }

  };


  // ============================================================
  // UPDATE GENDER
  // ============================================================

  const handleGenderUpdate = async () => {

    if (!gender) {

      alert("Please select your gender.");

      return;
    }


    try {

      const response = await fetch(
        `${API_BASE_URL}/settings/gender`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            gender: gender,
          }),
        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.detail || "Unable to update gender."
        );
      }


      setGender(data.gender || gender);

      alert("Gender updated successfully.");


    } catch (error) {

      console.error(error);

      alert(error.message);

    }

  };


  // ============================================================
  // REQUEST EMAIL OTP
  // ============================================================

  const handleSendOTP = async () => {

    if (!newEmail.trim()) {

      alert("Please enter your new email address.");

      return;
    }


    try {

      setEmailLoading(true);


      const response = await fetch(
        `${API_BASE_URL}/settings/email/request`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            new_email: newEmail.trim(),
          }),
        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.detail || "Unable to send OTP."
        );
      }


      setShowOtpBox(true);

      alert(
        `OTP has been sent to ${newEmail.trim()}.\n\n` +
        "Click OK to close this message. " +
        "Then enter the 6-digit OTP in the verification field. "
      );


    } catch (error) {

      console.error(error);

      alert(error.message);

    } finally {

      setEmailLoading(false);

    }

  };


  // ============================================================
  // VERIFY EMAIL OTP
  // ============================================================

  const handleVerifyOTP = async () => {

    if (!otp.trim()) {

      alert("Please enter the OTP.");

      return;
    }


    try {

      setOtpLoading(true);


      const response = await fetch(
        `${API_BASE_URL}/settings/email/verify`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            new_email: newEmail.trim(),
            otp: otp.trim(),
          }),
        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.detail || "OTP verification failed."
        );
      }


      alert(
        data.message ||
        "Email address updated successfully."
      );


      setCurrentEmail(newEmail.trim());

      setNewEmail("");
      setOtp("");

      setShowOtpBox(false);


    } catch (error) {

      console.error(error);

      alert(error.message);

    } finally {

      setOtpLoading(false);

    }

  };


  // ============================================================
  // CHANGE PASSWORD
  // ============================================================

  const handleChangePassword = async () => {

    if (!currentPassword) {

      alert("Please enter your current password.");

      return;
    }


    if (!newPassword) {

      alert("Please enter your new password.");

      return;
    }


    if (newPassword.length < 8) {

      alert(
        "New password must be at least 8 characters long."
      );

      return;
    }


    if (!confirmPassword) {

      alert("Please confirm your new password.");

      return;
    }


    if (newPassword !== confirmPassword) {

      alert(
        "New password and confirmation password do not match."
      );

      return;
    }


    try {

      setPasswordLoading(true);


      const response = await fetch(
        `${API_BASE_URL}/settings/password`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword,
          }),
        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.detail || "Unable to change password."
        );
      }


      alert(
        data.message ||
        "Password changed successfully."
      );


      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");


    } catch (error) {

      console.error(error);

      alert(error.message);

    } finally {

      setPasswordLoading(false);

    }

  };


  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (loading) {

    return (

      <div className="settings-loading">

        <div className="settings-loader"></div>

        <p>Loading account settings...</p>

      </div>

    );

  }


  // ============================================================
  // PAGE
  // ============================================================

  return (

    <div className="settings-page">


      {/* ======================================================
          DECORATIVE BACKGROUND
      ====================================================== */}

      <div className="settings-bg-circle settings-bg-circle-one"></div>

      <div className="settings-bg-circle settings-bg-circle-two"></div>

      <div className="settings-bg-circle settings-bg-circle-three"></div>

      <div className="settings-dots settings-dots-left"></div>

      <div className="settings-dots settings-dots-right"></div>


      {/* ======================================================
          HEADER
      ====================================================== */}

      <header className="settings-header">

        <button
          className="settings-back-button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >

          <ArrowLeft size={25} />

        </button>


        <div className="settings-title-area">

          <div className="settings-small-label">
            
          </div>

          <h1>
            Account Settings
          </h1>

          <p>
            Manage your account information and security
          </p>

        </div>


      </header>


      {/* ======================================================
          MAIN CONTENT
      ====================================================== */}

      <main className="settings-content">


        {/* ====================================================
            PERSONAL INFORMATION
        ==================================================== */}

        <section className="settings-card personal-card">

          <div className="settings-card-header">

            <div className="settings-card-icon">

              <User size={25} />

            </div>


            <div>

              <h2>
                Personal Information
              </h2>

              <p>
                Update the information you are allowed to change.
              </p>

            </div>

          </div>


          <div className="settings-form-grid">


            {/* PHONE */}

            <div className="settings-field-group">

              <label>

                <Phone size={17} />

                Phone Number

              </label>


              <div className="settings-input-row">

                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) =>
                    setPhoneNumber(e.target.value)
                  }
                  placeholder="Enter phone number"
                />


                <button
                  className="settings-primary-button"
                  onClick={handlePhoneUpdate}
                >

                  Save

                </button>

              </div>

            </div>


            {/* GENDER */}

            <div className="settings-field-group">

              <label>

                <User size={17} />

                Gender

              </label>


              <div className="settings-input-row">

                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value)
                  }
                >

                  <option value="">
                    Select gender
                  </option>

                  <option value="Male">
                    Male
                  </option>

                  <option value="Female">
                    Female
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>


                <button
                  className="settings-primary-button"
                  onClick={handleGenderUpdate}
                >

                  Save

                </button>

              </div>

            </div>


          </div>

        </section>


        {/* ====================================================
            EMAIL ADDRESS
        ==================================================== */}

        <section className="settings-card email-card">

          <div className="settings-card-header">

            <div className="settings-card-icon">

              <Mail size={25} />

            </div>


            <div>

              <h2>
                Email Address
              </h2>

              <p>
                Verify your new email address before changing it.
              </p>

            </div>

          </div>


          {/* CURRENT EMAIL */}

          <div className="current-email-box">

            <div className="current-email-left">

              <div className="email-mini-icon">

                <Mail size={20} />

              </div>


              <div>

                <span>
                  Current Email
                </span>

                <strong>
                  {currentEmail || "Not available"}
                </strong>

              </div>

            </div>


            <div className="verified-badge">

              <CheckCircle size={17} />

              Verified

            </div>

          </div>


          {/* NEW EMAIL */}

          <div className="settings-field-group email-input-group">

            <label>

              <Mail size={17} />

              New Email Address

            </label>


            <div className="email-action-row">

              <input
                type="email"
                value={newEmail}
                onChange={(e) =>
                  setNewEmail(e.target.value)
                }
                placeholder="Enter your new email"
              />


              <button
                className="settings-primary-button email-button"
                onClick={handleSendOTP}
                disabled={emailLoading}
              >

                {emailLoading ? (

                  <>
                    <span className="button-spinner"></span>
                    Sending...
                  </>

                ) : (

                  <>
                    <Send size={17} />
                    Send OTP
                  </>

                )}

              </button>

            </div>

          </div>


          {/* OTP */}

          {showOtpBox && (

            <div className="otp-section">

              <div className="otp-message">

                <ShieldCheck size={20} />

                <div>

                  <strong>
                    Verify your new email
                  </strong>

                  <span>
                    Enter the 6-digit OTP sent to{" "}
                    <b>{newEmail}</b>
                  </span>

                </div>

              </div>


              <div className="otp-action-row">

                <input
                  type="text"
                  maxLength="6"
                  value={otp}
                  onChange={(e) =>
                    setOtp(
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                  placeholder="Enter 6-digit OTP"
                />


                <button
                  className="settings-primary-button"
                  onClick={handleVerifyOTP}
                  disabled={otpLoading}
                >

                  {otpLoading
                    ? "Verifying..."
                    : "Verify Email"}

                </button>

              </div>

            </div>

          )}

        </section>


        {/* ====================================================
            SECURITY
        ==================================================== */}

        <section className="settings-card security-card">

          <div className="settings-card-header">

            <div className="settings-card-icon security-icon">

              <Lock size={25} />

            </div>


            <div>

              <h2>
                Security
              </h2>

              <p>
                Change your account password securely.
              </p>

            </div>

          </div>


          <div className="password-grid">


            {/* CURRENT PASSWORD */}

            <div className="settings-field-group">

              <label>

                <Lock size={17} />

                Current Password

              </label>


              <div className="password-input-wrapper">

                <input
                  type={
                    showCurrentPassword
                      ? "text"
                      : "password"
                  }
                  value={currentPassword}
                  onChange={(e) =>
                    setCurrentPassword(e.target.value)
                  }
                  placeholder="Enter current password"
                />


                <button
                  type="button"
                  onClick={() =>
                    setShowCurrentPassword(
                      !showCurrentPassword
                    )
                  }
                >

                  {showCurrentPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}

                </button>

              </div>

            </div>


            {/* NEW PASSWORD */}

            <div className="settings-field-group">

              <label>

                <Lock size={17} />

                New Password

              </label>


              <div className="password-input-wrapper">

                <input
                  type={
                    showNewPassword
                      ? "text"
                      : "password"
                  }
                  value={newPassword}
                  onChange={(e) =>
                    setNewPassword(e.target.value)
                  }
                  placeholder="Minimum 8 characters"
                />


                <button
                  type="button"
                  onClick={() =>
                    setShowNewPassword(
                      !showNewPassword
                    )
                  }
                >

                  {showNewPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}

                </button>

              </div>

            </div>


            {/* CONFIRM PASSWORD */}

            <div className="settings-field-group">

              <label>

                <Lock size={17} />

                Confirm New Password

              </label>


              <div className="password-input-wrapper">

                <input
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  placeholder="Confirm new password"
                />


                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      !showConfirmPassword
                    )
                  }
                >

                  {showConfirmPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}

                </button>

              </div>

            </div>


            {/* CHANGE PASSWORD BUTTON */}

            <div className="password-button-container">

              <button
                className="settings-primary-button change-password-button"
                onClick={handleChangePassword}
                disabled={passwordLoading}
              >

                {passwordLoading ? (

                  <>
                    <span className="button-spinner"></span>
                    Updating...
                  </>

                ) : (

                  <>
                    <ShieldCheck size={19} />
                    Change Password
                  </>

                )}

              </button>

            </div>


          </div>

        </section>


      </main>


    </div>

  );

}


export default Settings;