const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

const ADMIN_PERMISSIONS = [
  'manage_applications',
  'manage_students',
  'manage_payments',
  'manage_cohorts',
  'manage_programmes',
  'manage_classes',
  'manage_announcements',
  'manage_instructors',
  'manage_materials',
  'manage_assignments',
  'manage_attendance',
  'manage_certificates',
  'view_reports',
  'manage_settings',
];

const APPLICATION_STATUSES = {
  PENDING_PAYMENT: 'pending_payment',
  PAYMENT_CONFIRMED: 'payment_confirmed',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

const PAYMENT_STATUSES = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

const PAYMENT_TYPES = {
  FULL: 'full',
  DEPOSIT: 'deposit',
  INSTALMENT: 'instalment',
};

const ASSIGNMENT_STATUSES = {
  NOT_STARTED: 'not_started',
  SUBMITTED: 'submitted',
  LATE: 'late',
  UNDER_REVIEW: 'under_review',
  GRADED: 'graded',
};

const ATTENDANCE_STATUSES = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  EXCUSED: 'excused',
};

module.exports = {
  ROLES,
  ADMIN_PERMISSIONS,
  APPLICATION_STATUSES,
  PAYMENT_STATUSES,
  PAYMENT_TYPES,
  ASSIGNMENT_STATUSES,
  ATTENDANCE_STATUSES,
};
