import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Video, ClipboardList, Layers, ExternalLink } from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/cards/StatCard';
import Badge from '../../components/common/Badge';
import { LoadingSpinner, ErrorState } from '../../components/common/States';
import { formatDate, formatDateTime, extractApiError } from '../../utils/formatters';
import { ASSIGNMENT_STATUS_META } from '../../constants';

export default function InstructorOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/instructors/me/overview');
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Instructor Overview</h1>
        <p className="mt-1 text-sm text-[#6B7299]">
          Monitor your assigned cohorts, upcoming Google Meet classes, and student submissions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned Cohorts" value={data?.assignedCohortsCount || 0} icon={Layers} to="/instructor/cohorts" />
        <StatCard label="Total Students" value={data?.totalStudents || 0} icon={Users} accent="navy" to="/instructor/cohorts" />
        <StatCard label="Upcoming Classes" value={data?.upcomingClassesCount || 0} icon={Video} accent="blue" to="/instructor/schedule" />
        <StatCard
          label="Pending Grading"
          value={data?.pendingGradingCount || 0}
          subtext={`${data?.totalAssignmentsCount || 0} assignments`}
          icon={ClipboardList}
          accent="amber"
          to="/instructor/assignments"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="solven-card p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#18246A]">Upcoming Live Classes</h2>
            <Link to="/instructor/schedule" className="text-xs font-semibold text-[#2B44CC] hover:underline">
              Manage Schedule →
            </Link>
          </div>
          {data?.upcomingClasses?.length ? (
            <div className="mt-4 space-y-3">
              {data.upcomingClasses.map((c) => (
                <div key={c._id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E1E5FA] p-3.5">
                  <div>
                    <p className="font-semibold text-sm text-[#18246A]">{c.title}</p>
                    <p className="text-xs text-[#6B7299]">
                      {c.cohort?.name} • {formatDate(c.scheduledDate)} at {c.startTime}
                    </p>
                  </div>
                  <a
                    href={c.meetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-[#ECEFFF] px-2.5 py-1.5 text-xs font-bold text-[#2B44CC] hover:bg-[#c8eedc]"
                  >
                    Meet <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6B7299]">No upcoming classes scheduled.</p>
          )}
        </div>

        <div className="solven-card p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#18246A]">Recent Submissions</h2>
            <Link to="/instructor/assignments" className="text-xs font-semibold text-[#2B44CC] hover:underline">
              Grade Work →
            </Link>
          </div>
          {data?.recentSubmissions?.length ? (
            <div className="mt-4 space-y-3">
              {data.recentSubmissions.map((s) => {
                const st = ASSIGNMENT_STATUS_META[s.status] || { label: s.status, tone: 'slate' };
                return (
                  <div key={s._id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E1E5FA] p-3.5">
                    <div>
                      <p className="font-semibold text-sm text-[#18246A]">{s.student?.fullName}</p>
                      <p className="text-xs text-[#6B7299]">
                        {s.assignment?.title} • {formatDateTime(s.submittedAt)}
                      </p>
                    </div>
                    <Badge tone={st.tone}>
                      {s.status === 'graded' ? `${s.grade}/${s.maxScore}` : st.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6B7299]">No student submissions yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
