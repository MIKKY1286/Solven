import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Users,
  UserCheck,
  FileText,
  GraduationCap,
  Layers,
  CreditCard,
  Clock,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/cards/StatCard';
import { LoadingSpinner, ErrorState } from '../../components/common/States';
import { formatCurrency, formatDateTime, extractApiError } from '../../utils/formatters';

export default function AdminOverview() {
  const { hasPermission } = useAuth();
  const location = useLocation();
  const base = location.pathname.startsWith('/admin') ? '/admin' : '/super-admin';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/overview');
      setData(res.data.data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const kpis = data?.kpis || {};
  const revenueSeries = data?.charts?.revenueSeries || [];
  const programmeBreakdown = data?.charts?.programmeBreakdown || [];
  const activities = data?.recentActivities || [];

  const routeIfAllowed = (path, permission) =>
    !permission || hasPermission(permission) ? `${base}${path}` : undefined;

  const scrollToActivities = () => {
    document.getElementById('recent-activities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Academy Overview</h1>
        <p className="mt-1 text-sm text-[#6B7299]">
          Live operational metrics aggregated directly from MongoDB.
        </p>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Students"
          value={kpis.totalStudents ?? 0}
          icon={Users}
          accent="navy"
          to={routeIfAllowed('/students', 'manage_students')}
        />
        <StatCard
          label="Active Enrolled"
          value={kpis.activeStudents ?? 0}
          icon={UserCheck}
          to={routeIfAllowed('/students', 'manage_students')}
        />
        <StatCard
          label="Pending Applications"
          value={kpis.pendingApplications ?? 0}
          icon={FileText}
          accent="amber"
          to={routeIfAllowed('/applications', 'manage_applications')}
        />
        <StatCard
          label="Active Instructors"
          value={kpis.totalInstructors ?? 0}
          icon={GraduationCap}
          accent="blue"
          to={routeIfAllowed('/instructors', 'manage_instructors')}
        />
        <StatCard
          label="Active Cohorts"
          value={kpis.activeCohorts ?? 0}
          icon={Layers}
          accent="navy"
          to={routeIfAllowed('/cohorts', 'manage_cohorts')}
        />
        <StatCard
          label="Total Revenue"
          value={formatCurrency(kpis.totalRevenue || 0)}
          subtext={`${kpis.successfulPaymentsCount || 0} confirmed payments`}
          icon={CreditCard}
          to={routeIfAllowed('/payments', 'manage_payments')}
        />
        <StatCard
          label="Pending Payments"
          value={formatCurrency(kpis.pendingPaymentsAmount || 0)}
          subtext={`${kpis.pendingPaymentsCount || 0} pending transactions`}
          icon={Clock}
          accent="amber"
          to={routeIfAllowed('/payments', 'manage_payments')}
        />
        <StatCard
          label="Recent Audit Events"
          value={activities.length}
          subtext="Latest platform logs"
          icon={Activity}
          accent="blue"
          onClick={scrollToActivities}
        />
      </div>

      {/* Recharts Visualizations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="solven-card p-6 lg:col-span-7">
          <h2 className="font-heading text-base font-bold text-[#18246A]">Revenue Trend</h2>
          <p className="text-xs text-[#6B7299]">Verified Paystack revenue by month</p>
          <div className="mt-4 h-64">
            {revenueSeries.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries}>
                  <defs>
                    <linearGradient id="solvenRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2B44CC" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2B44CC" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5FA" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7299' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7299' }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Area type="monotone" dataKey="revenue" stroke="#2B44CC" strokeWidth={2} fill="url(#solvenRev)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#6B7299]">
                No verified revenue records yet.
              </div>
            )}
          </div>
        </div>

        <div className="solven-card p-6 lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-[#18246A]">Enrolment by Programme</h2>
          <p className="text-xs text-[#6B7299]">Approved student counts per track</p>
          <div className="mt-4 h-64">
            {programmeBreakdown.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={programmeBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5FA" />
                  <XAxis dataKey="programme" tick={{ fontSize: 11, fill: '#6B7299' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7299' }} />
                  <Tooltip />
                  <Bar dataKey="students" fill="#18246A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#6B7299]">
                No enrolled students yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div id="recent-activities" className="solven-card scroll-mt-24 p-6">
        <h2 className="font-heading text-base font-bold text-[#18246A]">Recent Platform Activities</h2>
        {activities.length === 0 ? (
          <p className="mt-3 text-sm text-[#6B7299]">No recent audit logs recorded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-[#E1E5FA]">
            {activities.map((act) => (
              <div key={act._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium text-[#18246A]">{act.summary || act.action}</p>
                  <p className="text-xs text-[#6B7299]">
                    {act.actorEmail} ({act.actorRole}) • {act.resourceType}
                  </p>
                </div>
                <span className="text-xs text-[#6B7299]">{formatDateTime(act.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
