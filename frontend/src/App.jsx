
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
import CareerDetails from "./pages/CareerDetails";
import SkillGapAnalysis from "./pages/SkillGapAnalysis";
import ResumeBuilder from "./pages/ResumeBuilder";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCareerManagement from "./pages/AdminCareerManagement";
import AdminCompetencyManagement from "./pages/AdminCompetencyManagement";
import AdminONetManagement from "./pages/AdminONetManagement";


function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* STUDENT AUTHENTICATION */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* STUDENT DASHBOARD */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />

        {/* STUDENT ASSESSMENT */}
        <Route path="/assessment" element={<Assessment />} />
        <Route path="/history/:studentId" element={<History />} />
        <Route path="/result" element={<Result />} />
<Route path="/result/:attemptId" element={<Result />} />

        {/* CAREER MANAGEMENT */}
        <Route path="/career-profile" element={<CareerProfile />} />
        <Route
          path="/recommendation"
          element={<Recommendation />}
        />

        <Route path="/resume-builder"
         element={<ResumeBuilder />} 
         />

        <Route
          path="/career-explorer/:careerId"
          element={<CareerDetails />}
        />
        <Route
          path="/skill-gap-analysis/:attemptId"
          element={<SkillGapAnalysis />}
        />
        <Route
          path="/skill-gap-analysis"
          element={<SkillGapAnalysis />}
        />
       

        {/* ADMIN AUTHENTICATION */}
        <Route path="/admin-login" element={<AdminLogin />} />

        {/* ADMIN DASHBOARD */}
        <Route
          path="/admin"
          element={<AdminDashboard />}
        />

        {/* ADMIN ASSESSMENT MANAGEMENT */}
        <Route
          path="/admin-assessment-management"
          element={
            <AdminDashboard initialModule="assessment" />
          }
        />

        {/* ADMIN COMPETENCY MANAGEMENT */}
        <Route
          path="/admin-competency-management"
          element={
            <AdminDashboard initialModule="competency" />
          }
        />

        {/* ADMIN CAREER MANAGEMENT */}
           <Route
      path="/admin-careers"
  element={<AdminCareerManagement />}

        />

        {/* ADMIN O*NET DATA MANAGEMENT */}
<Route
  path="/admin-onet"
  element={<AdminONetManagement />}
/>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
