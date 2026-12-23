import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Video,
  ClipboardList,
  CheckSquare,
  Megaphone,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { GoogleMeetIcon } from '../../components/common/BrandIcons';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/cards/StatCard';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { LoadingSpinner, ErrorState } from '../../components/common/States';
import { formatDate, formatDateTime, extractApiError } from '../../utils/formatters';

export default function StudentOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/enrollments/me/overview');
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

  const primary = data?.primaryEnrollment;
  const nextClass = data?.nextClass;

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#18246A] p-6 text-white">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F05A1F]">
          Student Learning Workspace
        </p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold text-white">
          Welcome back, {user?.fullName}
        </h1>
        {primary && (
          <p className="mt-1 text-sm text-slate-300">
            Enrolled in <strong className="text-white">{primary.programme?.title}</strong> • Cohort:{' '}
            <strong className="text-[#F05A1F]">{primary.cohort?.name}</strong>
          </p>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Learning Progress"
          value={`${primary?.progressPercentage || 0}%`}
          subtext={primary?.programme?.title || 'Enrolled Track'}
          icon={BookOpen}
          to="/student/programme"
        />
        <StatCard
          label="Attendance Rate"
          value={`${data?.attendancePercentage || 0}%`}
          subtext="Recorded live sessions"
          icon={CheckSquare}
          accent="navy"
          to="/student/attendance"
        />
        <StatCard
          label="Pending Assignments"
          value={data?.pendingAssignmentsCount || 0}
          subtext={`${data?.completedSubmissionsCount || 0} submitted`}
          icon={ClipboardList}
          accent="amber"
          to="/student/assignments"
        />
        <StatCard
          label="Upcoming Classes"
          value={data?.upcomingClasses?.length || 0}
          subtext="Scheduled via Google Meet"
          icon={Video}
          accent="blue"
          to="/student/classes"
        />
      </div>

      {/* Progress Bar + Next Live Class */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="solven-card p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#18246A]">Next Scheduled Class</h2>
            <Link to="/student/classes" className="text-xs font-semibold text-[#2B44CC] hover:underline">
              Full Schedule →
            </Link>
          </div>

          {nextClass ? (
            <div className="mt-4 rounded-xl border border-[#2B44CC]/20 bg-[#ECEFFF]/35 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge tone="emerald">{nextClass.cohort?.name}</Badge>
                  <h3 className="mt-2 font-heading text-lg font-bold text-[#18246A]">
                    {nextClass.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-2 text-xs text-[#3B4266]">
                    <Calendar className="h-3.5 w-3.5 text-[#2B44CC]" />
                    {formatDate(nextClass.scheduledDate)} • {nextClass.startTime} ({nextClass.durationMinutes} mins)
                  </p>
                  <p className="mt-1 text-xs text-[#6B7299]">
                    Instructor: {nextClass.instructor?.fullName}
                  </p>
                </div>
                <a href={nextClass.meetLink} target="_blank" rel="noreferrer">
                  <Button variant="secondary" className="!border-[#2B44CC]/25 hover:!bg-white">
                    <GoogleMeetIcon className="h-4 w-4" /> Join Google Meet <ExternalLink className="h-4 w-4" />
                  </Button>
                </a>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6B7299]">
              No upcoming live classes scheduled right now. Check back soon for instructor updates.
            </p>
          )}

          {/* Pending Assignments Preview */}
          <div className="mt-6 border-t border-[#E1E5FA] pt-5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-[#18246A]">Pending Assignments</h3>
              <Link to="/student/assignments" className="text-xs font-semibold text-[#2B44CC] hover:underline">
                View All →
              </Link>
            </div>
            {data?.pendingAssignments?.length ? (
              <div className="mt-3 space-y-2.5">
                {data.pendingAssignments.map((a) => (
                  <div
                    key={a._id}
                    className="flex items-center justify-between rounded-lg border border-[#E1E5FA] px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#18246A]">{a.title}</p>
                      <p className="text-xs text-[#6B7299]">Due {formatDateTime(a.dueDate)}</p>
                    </div>
                    <Link to="/student/assignments">
                      <Button size="xs" variant="secondary">Submit</Button>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#6B7299]">You have no overdue or pending assignments.</p>
            )}
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="solven-card p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#18246A]">
              <Megaphone className="h-4 w-4 text-[#2B44CC]" /> Recent Announcements
            </h2>
            <Link to="/student/announcements" className="text-xs font-semibold text-[#2B44CC] hover:underline">
              All →
            </Link>
          </div>
          {data?.recentAnnouncements?.length ? (
            <div className="mt-4 space-y-3">
              {data.recentAnnouncements.map((ann) => (
                <div key={ann._id} className="rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={ann.scope === 'academy' ? 'navy' : 'emerald'}>
                      {ann.scope === 'academy' ? 'Academy' : ann.cohort?.name || 'Cohort'}
                    </Badge>
                    <span className="text-[11px] text-[#6B7299]">{formatDate(ann.createdAt)}</span>
                  </div>
                  <h4 className="mt-2 font-heading text-sm font-bold text-[#18246A]">{ann.title}</h4>
                  <p className="mt-1 line-clamp-2 text-xs text-[#6B7299]">{ann.body}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6B7299]">No announcements published yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
