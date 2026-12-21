import {
  LayoutDashboard,
  Users,
  FileText,
  BookOpen,
  Layers,
  GraduationCap,
  ShieldCheck,
  CreditCard,
  Video,
  FolderOpen,
  ClipboardList,
  CheckSquare,
  Megaphone,
  Award,
  BarChart3,
  Settings,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const SUPER_ADMIN_NAV = [
  { to: '/super-admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/super-admin/students', label: 'Students', icon: Users },
  { to: '/super-admin/applications', label: 'Applications', icon: FileText },
  { to: '/super-admin/programmes', label: 'Programmes', icon: BookOpen },
  { to: '/super-admin/cohorts', label: 'Cohorts', icon: Layers },
  { to: '/super-admin/instructors', label: 'Instructors', icon: GraduationCap },
  { to: '/super-admin/administrators', label: 'Administrators', icon: ShieldCheck },
  { to: '/super-admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/super-admin/classes', label: 'Class Sessions', icon: Video },
  { to: '/super-admin/materials', label: 'Learning Materials', icon: FolderOpen },
  { to: '/super-admin/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/super-admin/attendance', label: 'Attendance', icon: CheckSquare },
  { to: '/super-admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/super-admin/certificates', label: 'Certificates', icon: Award },
  { to: '/super-admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/super-admin/settings', label: 'Settings', icon: Settings },
];

export default function SuperAdminPortal() {
  return <DashboardLayout portalTitle="Super Admin Control Centre" navItems={SUPER_ADMIN_NAV} />;
}
