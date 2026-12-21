import {
  LayoutDashboard,
  Users,
  FileText,
  BookOpen,
  Layers,
  GraduationCap,
  CreditCard,
  Video,
  FolderOpen,
  ClipboardList,
  CheckSquare,
  Megaphone,
  Award,
  BarChart3,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { useAuth } from '../../context/AuthContext';

export default function AdminPortal() {
  const { hasPermission } = useAuth();

  const allNav = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, perm: 'view_reports' },
    { to: '/admin/applications', label: 'Applications', icon: FileText, perm: 'manage_applications' },
    { to: '/admin/students', label: 'Students', icon: Users, perm: 'manage_students' },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard, perm: 'manage_payments' },
    { to: '/admin/programmes', label: 'Programmes', icon: BookOpen, perm: 'manage_programmes' },
    { to: '/admin/cohorts', label: 'Cohorts', icon: Layers, perm: 'manage_cohorts' },
    { to: '/admin/instructors', label: 'Instructors', icon: GraduationCap, perm: 'manage_instructors' },
    { to: '/admin/classes', label: 'Class Schedules', icon: Video, perm: 'manage_classes' },
    { to: '/admin/materials', label: 'Learning Materials', icon: FolderOpen, perm: 'manage_materials' },
    { to: '/admin/assignments', label: 'Assignments', icon: ClipboardList, perm: 'manage_assignments' },
    { to: '/admin/attendance', label: 'Attendance', icon: CheckSquare, perm: 'manage_attendance' },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone, perm: 'manage_announcements' },
    { to: '/admin/certificates', label: 'Certificates', icon: Award, perm: 'manage_certificates' },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3, perm: 'view_reports' },
  ];

  const allowedNav = allNav.filter((item) => !item.perm || hasPermission(item.perm));

  return <DashboardLayout portalTitle="Administrator Portal" navItems={allowedNav} />;
}
