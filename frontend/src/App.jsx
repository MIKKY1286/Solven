import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import PublicLayout from './layouts/PublicLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import ScrollToTopButton from './components/common/ScrollToTopButton';
import { ROLES } from './constants';

// Public & Auth Pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ProgrammesPage from './pages/public/ProgrammesPage';
import ProgrammeDetailPage from './pages/public/ProgrammeDetailPage';
import CurriculumPage from './pages/public/CurriculumPage';
import InstructorsPage from './pages/public/InstructorsPage';
import FaqsPage from './pages/public/FaqsPage';
import ContactPage from './pages/public/ContactPage';
import { PrivacyPolicyPage, TermsPage } from './pages/public/LegalPages';
import CertificateVerifyPage from './pages/public/CertificateVerifyPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import NotFoundPage from './pages/errors/NotFoundPage';

// Student Dashboard
import StudentPortal from './dashboards/student/StudentPortal';
import StudentOverview from './dashboards/student/StudentOverview';
import StudentProgramme from './dashboards/student/StudentProgramme';
import StudentClasses from './dashboards/student/StudentClasses';
import StudentMaterials from './dashboards/student/StudentMaterials';
import StudentAssignments from './dashboards/student/StudentAssignments';
import {
  StudentAttendance,
  StudentAnnouncements,
  StudentCertificates,
  StudentProfile,
} from './dashboards/student/StudentMiscPages';

// Instructor Dashboard & Shared Operational Modules
import InstructorPortal from './dashboards/instructor/InstructorPortal';
import InstructorOverview from './dashboards/instructor/InstructorOverview';
import InstructorClasses from './dashboards/instructor/InstructorClasses';
import ClassSchedulerManager from './dashboards/instructor/ClassSchedulerManager';
import MaterialsManager from './dashboards/instructor/MaterialsManager';
import AssignmentsManager from './dashboards/instructor/AssignmentsManager';
import AttendanceManager from './dashboards/instructor/AttendanceManager';
import AnnouncementsManager from './dashboards/instructor/AnnouncementsManager';

// Super Admin & Admin Dashboards
import SuperAdminPortal from './dashboards/super-admin/SuperAdminPortal';
import AdminPortal from './dashboards/admin/AdminPortal';
import AdminOverview from './dashboards/super-admin/AdminOverview';
import StudentsManager from './dashboards/super-admin/StudentsManager';
import ApplicationsManager from './dashboards/super-admin/ApplicationsManager';
import ProgrammesManager from './dashboards/super-admin/ProgrammesManager';
import CohortsManager from './dashboards/super-admin/CohortsManager';
import InstructorsManager from './dashboards/super-admin/InstructorsManager';
import AdministratorsManager from './dashboards/super-admin/AdministratorsManager';
import PaymentsManager from './dashboards/super-admin/PaymentsManager';
import CertificatesManager from './dashboards/super-admin/CertificatesManager';
import ReportsManager from './dashboards/super-admin/ReportsManager';
import SettingsManager from './dashboards/super-admin/SettingsManager';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ScrollToTopButton />
          <Routes>
            {/* Public Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/programmes" element={<ProgrammesPage />} />
              <Route
                path="/programmes/frontend-development"
                element={<ProgrammeDetailPage fixedSlug="frontend-development" />}
              />
              <Route
                path="/programmes/backend-development"
                element={<ProgrammeDetailPage fixedSlug="backend-development" />}
              />
              <Route path="/programmes/:slug" element={<ProgrammeDetailPage />} />
              <Route path="/curriculum" element={<CurriculumPage />} />
              <Route path="/instructors" element={<InstructorsPage />} />
              <Route path="/faqs" element={<FaqsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />
              <Route path="/verify" element={<CertificateVerifyPage />} />
              <Route path="/verify/:certificateId" element={<CertificateVerifyPage />} />
            </Route>

            {/* Student Portal */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
                  <StudentPortal />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentOverview />} />
              <Route path="programme" element={<StudentProgramme />} />
              <Route path="classes" element={<StudentClasses />} />
              <Route path="materials" element={<StudentMaterials />} />
              <Route path="assignments" element={<StudentAssignments />} />
              <Route path="attendance" element={<StudentAttendance />} />
              <Route path="announcements" element={<StudentAnnouncements />} />
              <Route path="certificates" element={<StudentCertificates />} />
              <Route path="profile" element={<StudentProfile />} />
            </Route>

            {/* Instructor Portal */}
            <Route
              path="/instructor"
              element={
                <ProtectedRoute allowedRoles={[ROLES.INSTRUCTOR]}>
                  <InstructorPortal />
                </ProtectedRoute>
              }
            >
              <Route index element={<InstructorOverview />} />
              <Route path="cohorts" element={<InstructorClasses />} />
              <Route path="schedule" element={<ClassSchedulerManager />} />
              <Route path="materials" element={<MaterialsManager />} />
              <Route path="assignments" element={<AssignmentsManager />} />
              <Route path="attendance" element={<AttendanceManager />} />
              <Route path="announcements" element={<AnnouncementsManager />} />
              <Route path="profile" element={<StudentProfile />} />
            </Route>

            {/* Administrator Portal (Permission-Gated) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}>
                  <AdminPortal />
                </ProtectedRoute>
              }
            >
              <Route
                index
                element={
                  <ProtectedRoute requiredPermission="view_reports">
                    <AdminOverview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="applications"
                element={
                  <ProtectedRoute requiredPermission="manage_applications">
                    <ApplicationsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="students"
                element={
                  <ProtectedRoute requiredPermission="manage_students">
                    <StudentsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="payments"
                element={
                  <ProtectedRoute requiredPermission="manage_payments">
                    <PaymentsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="programmes"
                element={
                  <ProtectedRoute requiredPermission="manage_programmes">
                    <ProgrammesManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="cohorts"
                element={
                  <ProtectedRoute requiredPermission="manage_cohorts">
                    <CohortsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="instructors"
                element={
                  <ProtectedRoute requiredPermission="manage_instructors">
                    <InstructorsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="classes"
                element={
                  <ProtectedRoute requiredPermission="manage_classes">
                    <ClassSchedulerManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="materials"
                element={
                  <ProtectedRoute requiredPermission="manage_materials">
                    <MaterialsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="assignments"
                element={
                  <ProtectedRoute requiredPermission="manage_assignments">
                    <AssignmentsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="attendance"
                element={
                  <ProtectedRoute requiredPermission="manage_attendance">
                    <AttendanceManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="announcements"
                element={
                  <ProtectedRoute requiredPermission="manage_announcements">
                    <AnnouncementsManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="certificates"
                element={
                  <ProtectedRoute requiredPermission="manage_certificates">
                    <CertificatesManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="reports"
                element={
                  <ProtectedRoute requiredPermission="view_reports">
                    <ReportsManager />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Super Admin Control Centre */}
            <Route
              path="/super-admin"
              element={
                <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
                  <SuperAdminPortal />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="students" element={<StudentsManager />} />
              <Route path="applications" element={<ApplicationsManager />} />
              <Route path="programmes" element={<ProgrammesManager />} />
              <Route path="cohorts" element={<CohortsManager />} />
              <Route path="instructors" element={<InstructorsManager />} />
              <Route path="administrators" element={<AdministratorsManager />} />
              <Route path="payments" element={<PaymentsManager />} />
              <Route path="classes" element={<ClassSchedulerManager />} />
              <Route path="materials" element={<MaterialsManager />} />
              <Route path="assignments" element={<AssignmentsManager />} />
              <Route path="attendance" element={<AttendanceManager />} />
              <Route path="announcements" element={<AnnouncementsManager />} />
              <Route path="certificates" element={<CertificatesManager />} />
              <Route path="reports" element={<ReportsManager />} />
              <Route path="settings" element={<SettingsManager />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
