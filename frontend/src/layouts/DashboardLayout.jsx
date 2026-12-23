import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { Menu, X, LogOut, ExternalLink } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import InstallAppButton from '../components/common/InstallAppButton';
import NotificationBell from '../components/navigation/NotificationBell';
import { Avatar } from '../components/common/States';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, ROLE_DASHBOARD_HOME } from '../constants';

export default function DashboardLayout({ portalTitle, navItems = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardHome = navItems[0]?.to || ROLE_DASHBOARD_HOME[user?.role] || '/student';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#18246A] text-[#C7CEFC]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to={dashboardHome} onClick={() => setSidebarOpen(false)} title={`${portalTitle} Home`}>
          <BrandLogo variant="light" size="sm" />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-[#C7CEFC] hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-white/10 px-5 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F05A1F]">
          {portalTitle}
        </p>
      </div>

      <nav className="navy-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#F05A1F] text-white shadow-sm'
                    : 'text-[#C7CEFC]/90 hover:bg-[#23338E] hover:text-white'
                }`
              }
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-[#223289] px-3 py-2.5">
          <Avatar src={user?.avatarUrl} name={user?.fullName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-[11px] text-[#C7CEFC]/80">
              {ROLE_LABELS[user?.role] || user?.role}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-[#C7CEFC] transition hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7FF]">
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:block">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#141D52]/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 max-w-[85vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E1E5FA] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#E1E5FA] p-2 text-[#182046] lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-heading text-sm font-bold text-[#182046]">{portalTitle}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <InstallAppButton variant="compact" className="hidden md:inline-flex" />
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-xl border border-[#E1E5FA] px-3 py-1.5 text-xs font-semibold text-[#2B44CC] transition hover:bg-[#F6F7FF] sm:inline-flex"
            >
              Public Site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
