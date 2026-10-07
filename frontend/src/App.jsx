import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Settings from "./pages/Settings";
import Result from "./pages/Result";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Assessment from "./pages/Assessment";
import Recommendation from "./pages/Recommendation";
import Profile from "./pages/Profile";
import CareerProfile from "./pages/CareerProfile";

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route
          path="/"
          element={<Login />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
  path="/forgot-password"
  element={<ForgotPassword />}
/>

<Route
  path="/reset-password"
  element={<ResetPassword />}
/>

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/profile"
          element={<Profile />}
        />

      

        <Route
          path="/history/:studentId"
          element={<History />}
        />

        <Route
          path="/career-profile"
          element={<CareerProfile />}
        />
        <Route
          path="/assessment"
          element={<Assessment />}
        />
          <Route
                    path="/settings"
                    element={<Settings />}
                />


   <Route
  path="/recommendation"
  element={<Recommendation />}
/>
      </Routes>

    </BrowserRouter>
  );
}

export default App;