import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Bell,
  UserCircle,
  ChevronDown,
  CheckCircle,
  Clock
} from "lucide-react";

import "./Navbar.css";


function Navbar() {

  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [studentName, setStudentName] = useState(
    localStorage.getItem("student_name") || "Student"
  );


  // =========================================================
  // LOAD NOTIFICATIONS
  // =========================================================

  const loadNotifications = async () => {

    try {

      const token =
        localStorage.getItem("access_token");


      if (!token) {

        return;

      }


      const response = await fetch(
        "https://career-mentor-system.onrender.com/notifications",
        {
          method: "GET",

          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json"
          }
        }
      );


      if (!response.ok) {

        console.error(
          "Failed to load notifications:",
          response.status
        );

        return;

      }


      const data =
        await response.json();


      setNotifications(data);


    } catch (error) {

      console.error(
        "Notification loading error:",
        error
      );

    }

  };


  // =========================================================
  // LOAD STUDENT NAME
  // =========================================================

  useEffect(() => {

    const savedName =
      localStorage.getItem("student_name");


    if (savedName) {

      setStudentName(savedName);

    }

  }, []);


  // =========================================================
  // LOAD NOTIFICATIONS
  // =========================================================

  useEffect(() => {

    loadNotifications();


    // Refresh every 30 seconds
    const interval = setInterval(
      loadNotifications,
      30000
    );


    return () =>
      clearInterval(interval);

  }, []);


  // =========================================================
  // UNREAD COUNT
  // =========================================================

  const unreadCount =
    notifications.filter(
      (notification) =>
        !notification.is_read
    ).length;


  // =========================================================
  // LOGOUT
  // =========================================================

  const handleLogout = () => {

    localStorage.removeItem("access_token");
    localStorage.removeItem("student_name");

    navigate("/login");

  };


  // =========================================================
  // FORMAT DATE
  // =========================================================

  const formatDate = (date) => {

    if (!date) {

      return "";

    }


    return new Date(date).toLocaleDateString(
      "en-MY",
      {
        day: "numeric",
        month: "short",
        year: "numeric"
      }
    );

  };


  // =========================================================
  // RENDER
  // =========================================================

  return (

    <header className="navbar">


      {/* =====================================================
          LEFT SIDE
      ===================================================== */}

      <div className="navbar-left">

        <div
          className="navbar-logo"
          onClick={() =>
            navigate("/dashboard")
          }
        >
          CMS
        </div>


        <div className="navbar-system-name">
          Career Management System
        </div>

      </div>


      {/* =====================================================
          RIGHT SIDE
      ===================================================== */}

      <div className="navbar-right">


        {/* ===================================================
            NOTIFICATION
        =================================================== */}

        <div className="navbar-notification-wrapper">


          <button
            type="button"
            className="navbar-icon-button"
            onClick={() =>
              setShowNotifications(
                !showNotifications
              )
            }
            aria-label="Notifications"
          >

            <Bell size={22} />


            {unreadCount > 0 && (

              <span className="notification-badge">

                {unreadCount > 9
                  ? "9+"
                  : unreadCount}

              </span>

            )}

          </button>


          {/* =================================================
              NOTIFICATION DROPDOWN

              Notifications are DISPLAY ONLY.
              Clicking a notification does NOT open a
              notification details page.
          ================================================= */}

          {showNotifications && (

            <div className="notification-dropdown">


              {/* =================================================
                  DROPDOWN HEADER
              ================================================= */}

              <div className="notification-dropdown-header">

                <div>

                  <h3>
                    Notifications
                  </h3>

                  <span>
                    {unreadCount} unread
                  </span>

                </div>

              </div>


              {/* =================================================
                  NOTIFICATION LIST
              ================================================= */}

              <div className="notification-list">

                {notifications.length === 0 ? (

                  <div className="notification-empty">

                    <Bell size={30} />

                    <p>
                      No notifications
                    </p>

                  </div>

                ) : (

                  notifications.map(
                    (notification) => (

                      /*
                       * DISPLAY-ONLY NOTIFICATION
                       *
                       * This is intentionally a DIV rather
                       * than a BUTTON. There is no onClick and
                       * no navigate() here.
                       */

                      <div
                        key={
                          notification.notification_id
                        }
                        className={
                          `notification-item ${
                            !notification.is_read
                              ? "unread"
                              : ""
                          }`
                        }
                      >


                        {/* NOTIFICATION ICON */}

                        <div className="notification-item-icon">

                          <Bell size={18} />

                        </div>


                        {/* NOTIFICATION CONTENT */}

                        <div className="notification-item-content">


                          {/* TITLE */}

                          <div className="notification-item-title">

                            {notification.title}

                          </div>


                          {/* MESSAGE */}

                          <div className="notification-item-message">

                            {notification.message}

                          </div>


                          {/* DATE + READ STATUS */}

                          <div className="notification-item-footer">

                            <span>

                              <Clock size={13} />

                              {formatDate(
                                notification.created_at
                              )}

                            </span>


                            {notification.is_read && (

                              <span className="notification-read-status">

                                <CheckCircle
                                  size={13}
                                />

                                Read

                              </span>

                            )}

                          </div>


                        </div>


                        {/* UNREAD DOT */}

                        {!notification.is_read && (

                          <span className="unread-dot"></span>

                        )}

                      </div>

                    )

                  )

                )}

              </div>


              {/* =================================================
                  NO VIEW ALL BUTTON
              ================================================= */}

            </div>

          )}

        </div>


        {/* ===================================================
            PROFILE
        =================================================== */}

        <div className="navbar-profile-wrapper">


          <button
            type="button"
            className="navbar-profile-button"
            onClick={() =>
              setShowProfile(
                !showProfile
              )
            }
          >

            <UserCircle size={38} />


            <div className="navbar-profile-text">

              <span className="navbar-profile-name">

                {studentName}

              </span>


              <span className="navbar-profile-role">

                Student

              </span>

            </div>


            <ChevronDown size={17} />

          </button>


          {/* =================================================
              PROFILE DROPDOWN
          ================================================= */}

          {showProfile && (

            <div className="profile-dropdown">


              <button
                type="button"
                onClick={() => {

                  setShowProfile(false);

                  navigate("/profile");

                }}
              >

                <UserCircle size={18} />

                Profile

              </button>


              <button
                type="button"
                onClick={() => {

                  setShowProfile(false);

                  navigate("/settings");

                }}
              >

                Settings

              </button>


              <div className="profile-dropdown-divider"></div>


              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >

                Logout

              </button>


            </div>

          )}

        </div>


      </div>

    </header>

  );

}


export default Navbar;
