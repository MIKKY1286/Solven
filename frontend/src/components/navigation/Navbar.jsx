import { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, LayoutDashboard } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import Button from '../common/Button';
import InstallAppButton from '../common/InstallAppButton';
import { useAuth } from '../../context/AuthContext';
import { ROLE_DASHBOARD_HOME } from '../../constants';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/about', label: 'About Us' },
  { to: '/instructors', label: 'Instructors' },
  { to: '/faqs', label: 'FAQs' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isLavenderTop = location.pathname === '/' || location.pathname === '/login';
  const dashboardPath = user ? ROLE_DASHBOARD_HOME[user.role] || '/student' : '/login';

  return (
    <header
      className={`sticky top-0 z-40 transition-colors ${
        isLavenderTop
          ? 'border-b border-white/35 bg-[#C7CEFC]/90 backdrop-blur-md'
          : 'border-b border-[#E1E5FA] bg-white/95 backdrop-blur-md'
      }`}
    >
      <div className="solven-container flex h-20 items-center justify-between gap-6">
        <Link to="/" className="shrink-0" aria-label="SOLVENN Home">
          <BrandLogo variant="dark" showTagline />
        </Link>

        {/* Centre Navigation — Active link highlighted in Vibrant Coral Orange */}
        <nav className="hidden items-center gap-2 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'text-[#F05A1F]'
                    : 'text-[#182046] hover:text-[#2B44CC]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions — Royal Indigo ENROLL NOW button matching template */}
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <Button variant="navy" onClick={() => navigate(dashboardPath)}>
              <LayoutDashboard className="h-4 w-4" />
              Open Portal
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#182046] transition hover:text-[#F05A1F]"
              >
                Login
              </Link>
              <Button
                variant="navy"
                className="!rounded-lg !px-6 !py-2.5 text-xs font-bold uppercase tracking-wider shadow-md shadow-[#2B44CC]/20"
                onClick={() => navigate('/register')}
              >
                ENROLL NOW
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-xl border border-[#2B44CC]/20 bg-white/60 p-2 text-[#182046] lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E1E5FA] bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-[#FFF1EB] text-[#F05A1F]'
                      : 'text-[#182046] hover:bg-[#F6F7FF]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/curriculum"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#182046] hover:bg-[#F6F7FF]"
            >
              Curriculum
            </NavLink>
            <NavLink
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#182046] hover:bg-[#F6F7FF]"
            >
              Contact
            </NavLink>
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E1E5FA] pt-4">
            <InstallAppButton className="w-full" />
            {user ? (
              <Button
                variant="navy"
                className="w-full"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(dashboardPath);
                }}
              >
                <LayoutDashboard className="h-4 w-4" /> Open Portal
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/login');
                  }}
                >
                  Login
                </Button>
                <Button
                  variant="navy"
                  className="w-full uppercase tracking-wider"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/register');
                  }}
                >
                  ENROLL NOW
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
