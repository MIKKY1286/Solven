import { useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Video,
  FolderOpen,
  ClipboardList,
  CheckSquare,
  Megaphone,
  Award,
  UserCircle,
  Clock,
  CreditCard,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { APPLICATION_STATUS_META } from '../../constants';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';

const STUDENT_NAV = [
  { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/student/programme', label: 'My Programme', icon: BookOpen },
  { to: '/student/classes', label: 'Class Schedule', icon: Video },
  { to: '/student/materials', label: 'Learning Materials', icon: FolderOpen },
  { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/student/attendance', label: 'Attendance', icon: CheckSquare },
  { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/student/certificates', label: 'Certificates', icon: Award },
  { to: '/student/profile', label: 'Profile', icon: UserCircle },
];

function PendingAdmissionPortal() {
  const { user, applications, logout, refreshProfile } = useAuth();
  const toast = useToast();
  const [payingId, setPayingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const handlePayNow = async (app) => {
    try {
      setPayingId(app._id);
      const res = await api.post('/payments/initialize', {
        applicationId: app._id,
        paymentType: app.paymentPlan || 'full',
        callbackUrl: `${window.location.origin}/register`,
      });
      if (res.data.data?.authorizationUrl) {
        window.location.href = res.data.data.authorizationUrl;
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to initialize Paystack payment.'));
    } finally {
      setPayingId(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshProfile();
      toast.info('Application status refreshed.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7FF]">
      <header className="border-b border-[#E1E5FA] bg-white">
        <div className="solven-container flex h-16 items-center justify-between">
          <Link to="/">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-[#6B7299] sm:inline">
              {user?.email}
            </span>
            <Button variant="secondary" size="xs" onClick={logout}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="solven-container max-w-3xl py-12">
        <div className="solven-card overflow-hidden">
          <div className="bg-[#18246A] px-6 py-6 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F05A1F]">
              Admissions Status Portal
            </p>
            <h1 className="mt-1 font-heading text-2xl font-extrabold text-white">
              Welcome, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Full Student Learning Dashboard access unlocks automatically once your admission is
              approved by SOLVENN administration.
            </p>
          </div>

          <div className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#18246A]">
                Your Applications ({applications.length})
              </h2>
              <Button variant="secondary" size="xs" loading={refreshing} onClick={handleRefresh}>
                <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
              </Button>
            </div>

            {applications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center">
                <p className="text-sm font-medium text-[#18246A]">
                  You have not submitted a programme application yet.
                </p>
                <Link to="/register" className="mt-4 inline-block">
                  <Button>Start Programme Application</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => {
                  const statusInfo = APPLICATION_STATUS_META[app.status] || {
                    label: app.status,
                    tone: 'slate',
                  };
                  return (
                    <div
                      key={app._id}
                      className="rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#2B44CC]">
                            {app.referenceCode}
                          </span>
                          <h3 className="mt-1 font-heading text-lg font-bold text-[#18246A]">
                            {app.programme?.title}
                          </h3>
                          <p className="text-xs text-[#6B7299]">
                            Cohort: {app.cohort?.name} ({app.cohort?.code}) • Starts{' '}
                            {formatDate(app.cohort?.startDate)}
                          </p>
                        </div>
                        <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                      </div>

                      <div className="mt-4 grid gap-3 border-t border-[#E1E5FA] pt-4 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-[#6B7299]">Expected Fee</span>
                          <p className="font-bold text-[#18246A]">
                            {formatCurrency(app.expectedFee, app.currency)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#6B7299]">Amount Paid</span>
                          <p className="font-bold text-[#2B44CC]">
                            {formatCurrency(app.amountPaid, app.currency)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#6B7299]">Payment Status</span>
                          <p className="font-bold uppercase text-[#18246A]">{app.paymentStatus}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        {app.status === 'pending_payment' && (
                          <Button
                            size="sm"
                            loading={payingId === app._id}
                            onClick={() => handlePayNow(app)}
                          >
                            <CreditCard className="h-4 w-4" /> Complete Payment via Paystack
                          </Button>
                        )}
                        {(app.status === 'payment_confirmed' || app.status === 'under_review') && (
                          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2B44CC]">
                            <Clock className="h-4 w-4" />
                            Payment confirmed — awaiting admissions board approval.
                          </div>
                        )}
                        {app.status === 'approved' && (
                          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2B44CC]">
                            <CheckCircle2 className="h-4 w-4" /> Approved! Refresh to enter portal.
                          </div>
                        )}
                        {app.status === 'rejected' && (
                          <div className="inline-flex items-center gap-2 text-xs font-medium text-red-700">
                            <XCircle className="h-4 w-4" />
                            {app.rejectionReason || 'Application was not approved for this cohort.'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function StudentPortal() {
  const { hasApprovedEnrollment } = useAuth();

  if (!hasApprovedEnrollment) {
    return <PendingAdmissionPortal />;
  }

  return <DashboardLayout portalTitle="Student Portal" navItems={STUDENT_NAV} />;
}
