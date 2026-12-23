import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Compass,
  GraduationCap,
  Home,
  LayoutDashboard,
  MessageSquare,
  Terminal,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { ROLE_DASHBOARD_HOME } from '../../constants';

const QUICK_LINKS = [
  {
    to: '/programmes',
    title: 'Explore Programmes',
    desc: 'Frontend & Backend engineering tracks',
    icon: BookOpen,
  },
  {
    to: '/register',
    title: 'Apply for Admission',
    desc: 'Reserve your seat in an upcoming cohort',
    icon: GraduationCap,
  },
  {
    to: '/verify',
    title: 'Verify a Certificate',
    desc: 'Authenticate a SOLVENN graduate ID',
    icon: Award,
  },
  {
    to: '/contact',
    title: 'Contact Admissions',
    desc: 'Get direct help from our support team',
    icon: MessageSquare,
  },
];

export default function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const attemptedPath = `${location.pathname}${location.search || ''}`;
  const dashboardPath = user?.role ? ROLE_DASHBOARD_HOME[user.role] : null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F6F7FF] text-[#182046]">
      {/* Subtle Architectural Grid & Ambient Periwinkle / Coral Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 14%, rgba(196, 203, 252, 0.55) 0%, transparent 44%), radial-gradient(circle at 88% 82%, rgba(240, 90, 31, 0.10) 0%, transparent 40%), linear-gradient(to right, rgba(43, 68, 204, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(43, 68, 204, 0.04) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 44px 44px, 44px 44px',
        }}
      />

      {/* Top Minimal Brand Bar */}
      <header className="relative z-10 border-b border-[#E1E5FA]/80 bg-white/75 backdrop-blur-md">
        <div className="solven-container flex h-16 items-center justify-between">
          <Link to="/" aria-label="SOLVENN Homepage">
            <BrandLogo showTagline size="sm" />
          </Link>
          <div className="flex items-center gap-2.5">
            {dashboardPath ? (
              <Link to={dashboardPath}>
                <Button size="sm" variant="navy">
                  <LayoutDashboard className="h-3.5 w-3.5" /> My Portal
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-block">
                  <Button size="sm" variant="ghost">
                    Portal Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" variant="navy">
                    Apply Now
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 items-center py-12 sm:py-16">
        <div className="solven-container w-full">
          {/* Centerpiece Split Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-[28px] border border-[#DCE0FA] bg-white shadow-[0_24px_60px_-20px_rgba(24,36,106,0.16)]"
          >
            <div className="grid lg:grid-cols-12">
              {/* Left Visual Panel — Sculptural 404 + Route Diagnostics Card */}
              <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#18246A] via-[#1E2E85] to-[#2B44CC] p-8 text-white sm:p-10 lg:col-span-5">
                {/* Soft subtle radial ring decoration */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10 bg-[#C7CEFC]/10 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-16 h-52 w-52 rounded-full bg-[#F05A1F]/20 blur-2xl"
                />

                <div className="relative flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#DFE4FE] backdrop-blur-sm">
                    <Compass className="h-3.5 w-3.5 text-[#F05A1F]" />
                    Route Diagnostics
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#C7CEFC]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#F05A1F]" />
                    HTTP 404
                  </span>
                </div>

                {/* Sculptural 404 Numerals */}
                <div className="relative my-8 sm:my-10">
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="flex items-baseline gap-1 font-heading text-[84px] font-extrabold leading-none tracking-tight sm:text-[104px]"
                  >
                    <span className="text-white">4</span>
                    <span className="relative inline-flex h-[74px] w-[74px] items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-[#F05A1F] shadow-inner backdrop-blur-sm sm:h-[88px] sm:w-[88px]">
                      0
                      <span className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full bg-[#F05A1F] ring-4 ring-[#1E2E85]" />
                    </span>
                    <span className="text-[#C7CEFC]">4</span>
                  </motion.div>
                  <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#C7CEFC]/90">
                    The requested endpoint does not match any active SOLVENN curriculum, portal, or public page.
                  </p>
                </div>

                {/* Live Terminal Path Readout */}
                <div className="relative rounded-2xl border border-white/15 bg-[#10184B]/80 p-4 font-mono text-xs backdrop-blur-md">
                  <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#F05A1F]/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-300/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#9AA6E8]">
                      <Terminal className="h-3 w-3" /> router.resolve()
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] leading-relaxed">
                    <div className="flex items-center gap-2 text-[#C7CEFC]">
                      <span className="text-[#F05A1F]">GET</span>
                      <span className="truncate font-semibold text-white" title={attemptedPath}>
                        {attemptedPath}
                      </span>
                    </div>
                    <div className="text-[#8F9BE0]">
                      status: <span className="text-amber-300">404 Not Found</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Guidance & Action Panel */}
              <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7 lg:p-12">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#ECEFFF] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#2B44CC]">
                  Error 404 · Page Not Found
                </span>

                <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-[#18246A] sm:text-4xl">
                  Looks like this page hasn&apos;t been shipped yet.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#6B7299] sm:text-base">
                  The SOLVENN link you followed may have moved, expired, or contain a small typo in the address bar.
                  Use one of the actions below to get right back on track.
                </p>

                {/* Primary & Secondary Action Buttons */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link to="/">
                    <Button size="lg" variant="primary">
                      <Home className="h-4 w-4" /> Return to Homepage
                    </Button>
                  </Link>
                  <Button size="lg" variant="secondary" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4" /> Go Back
                  </Button>
                  {dashboardPath && (
                    <Link to={dashboardPath}>
                      <Button size="lg" variant="mint">
                        <LayoutDashboard className="h-4 w-4" /> Open My Dashboard
                      </Button>
                    </Link>
                  )}
                </div>

                {/* Popular Destinations */}
                <div className="mt-9 border-t border-[#E6E9FA] pt-7">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7299]">
                    Popular SOLVENN Destinations
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {QUICK_LINKS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="group flex items-start gap-3 rounded-2xl border border-[#E6E9FA] bg-[#F6F7FF]/70 p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2B44CC]/35 hover:bg-white hover:shadow-md hover:shadow-[#2B44CC]/5"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFF] text-[#2B44CC] transition-colors group-hover:bg-[#2B44CC] group-hover:text-white">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-heading text-sm font-bold text-[#18246A] group-hover:text-[#2B44CC]">
                                {item.title}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9AA0C2] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F05A1F]" />
                            </div>
                            <p className="mt-0.5 text-xs text-[#6B7299]">{item.desc}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 py-5 text-center text-xs text-[#6B7299]">
        © {new Date().getFullYear()} SOLVENN Academy · Learn. Build. Become.
      </footer>
    </div>
  );
}
