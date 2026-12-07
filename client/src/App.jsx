import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

import AboutPage from './pages/AboutPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import BrowseJobs from './pages/student/BrowseJobs';
import JobDetails from './pages/student/JobDetails';
import MyApplications from './pages/student/MyApplications';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentInterviews from './pages/student/StudentInterviews';
import StudentNotifications from './pages/student/StudentNotifications';
import StudentProfile from './pages/student/StudentProfile';

import CompanyProfile from './pages/recruiter/CompanyProfile';
import CreateJob from './pages/recruiter/CreateJob';
import JobApplicants from './pages/recruiter/JobApplicants';
import ManageJobs from './pages/recruiter/ManageJobs';
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import RecruiterNotifications from './pages/recruiter/RecruiterNotifications';
import ScheduleInterviews from './pages/recruiter/ScheduleInterviews';

import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageAdminJobs from './pages/admin/ManageAdminJobs';
import ManageCompanies from './pages/admin/ManageCompanies';
import ManageNotifications from './pages/admin/ManageNotifications';
import ManageRecruiters from './pages/admin/ManageRecruiters';
import ManageStudents from './pages/admin/ManageStudents';

const App = () => (
  <ToastProvider>
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<DashboardLayout title="Student Portal" />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<StudentProfile />} />
              <Route path="/student/jobs" element={<BrowseJobs />} />
              <Route path="/student/jobs/:id" element={<JobDetails />} />
              <Route path="/student/applications" element={<MyApplications />} />
              <Route path="/student/interviews" element={<StudentInterviews />} />
              <Route path="/student/notifications" element={<StudentNotifications />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['recruiter']} />}>
            <Route element={<DashboardLayout title="Recruiter Portal" />}>
              <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
              <Route path="/recruiter/company" element={<CompanyProfile />} />
              <Route path="/recruiter/jobs/new" element={<CreateJob />} />
              <Route path="/recruiter/jobs/:id/edit" element={<CreateJob />} />
              <Route path="/recruiter/jobs" element={<ManageJobs />} />
              <Route path="/recruiter/jobs/:jobId/applicants" element={<JobApplicants />} />
              <Route path="/recruiter/interviews" element={<ScheduleInterviews />} />
              <Route path="/recruiter/notifications" element={<RecruiterNotifications />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<DashboardLayout title="Placement Admin Portal" />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/students" element={<ManageStudents />} />
              <Route path="/admin/recruiters" element={<ManageRecruiters />} />
              <Route path="/admin/companies" element={<ManageCompanies />} />
              <Route path="/admin/jobs" element={<ManageAdminJobs />} />
              <Route path="/admin/analytics" element={<AdminAnalytics />} />
              <Route path="/admin/notifications" element={<ManageNotifications />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  </ToastProvider>
);

export default App;
