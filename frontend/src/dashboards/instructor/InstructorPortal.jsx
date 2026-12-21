import {
  LayoutDashboard,
  Users,
  Video,
  FolderOpen,
  ClipboardList,
  CheckSquare,
  Megaphone,
  UserCircle,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const INSTRUCTOR_NAV = [
  { to: '/instructor', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/instructor/cohorts', label: 'My Classes', icon: Users },
  { to: '/instructor/schedule', label: 'Class Schedule', icon: Video },
  { to: '/instructor/materials', label: 'Learning Materials', icon: FolderOpen },
  { to: '/instructor/assignments', label: 'Assignments & Grading', icon: ClipboardList },
  { to: '/instructor/attendance', label: 'Attendance', icon: CheckSquare },
  { to: '/instructor/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/instructor/profile', label: 'Profile', icon: UserCircle },
];

export default function InstructorPortal() {
  return <DashboardLayout portalTitle="Instructor Workspace" navItems={INSTRUCTOR_NAV} />;
}
