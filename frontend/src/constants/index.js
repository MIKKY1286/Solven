export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

export const ROLE_LABELS = {
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  instructor: 'Instructor',
  student: 'Student',
};

export const ROLE_DASHBOARD_HOME = {
  super_admin: '/super-admin',
  admin: '/admin',
  instructor: '/instructor',
  student: '/student',
};

export const ADMIN_PERMISSIONS = [
  { key: 'manage_applications', label: 'Review & Approve Applications' },
  { key: 'manage_students', label: 'Manage Student Records' },
  { key: 'manage_payments', label: 'Monitor Payments & Revenue' },
  { key: 'manage_cohorts', label: 'Manage Cohorts' },
  { key: 'manage_programmes', label: 'Manage Programmes & Curriculum' },
  { key: 'manage_classes', label: 'Manage Class Schedules' },
  { key: 'manage_materials', label: 'Manage Learning Materials' },
  { key: 'manage_assignments', label: 'Manage Assignments' },
  { key: 'manage_attendance', label: 'Monitor Attendance' },
  { key: 'manage_announcements', label: 'Publish Announcements' },
  { key: 'manage_instructors', label: 'Manage Instructors' },
  { key: 'manage_certificates', label: 'Issue & Revoke Certificates' },
  { key: 'view_reports', label: 'View Operational Reports' },
  { key: 'manage_settings', label: 'Manage Testimonials & FAQs' },
];

export const APPLICATION_STATUS_META = {
  pending_payment: { label: 'Pending Payment', tone: 'amber' },
  payment_confirmed: { label: 'Payment Confirmed', tone: 'blue' },
  under_review: { label: 'Under Review', tone: 'indigo' },
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const PAYMENT_STATUS_META = {
  pending: { label: 'Pending', tone: 'amber' },
  success: { label: 'Successful', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'red' },
  refunded: { label: 'Refunded', tone: 'slate' },
};

export const ASSIGNMENT_STATUS_META = {
  not_started: { label: 'Not Started', tone: 'slate' },
  submitted: { label: 'Submitted', tone: 'blue' },
  late: { label: 'Late', tone: 'amber' },
  under_review: { label: 'Under Review', tone: 'indigo' },
  graded: { label: 'Graded', tone: 'emerald' },
};

export const ATTENDANCE_STATUS_META = {
  present: { label: 'Present', tone: 'emerald' },
  late: { label: 'Late', tone: 'amber' },
  excused: { label: 'Excused', tone: 'blue' },
  absent: { label: 'Absent', tone: 'red' },
};
