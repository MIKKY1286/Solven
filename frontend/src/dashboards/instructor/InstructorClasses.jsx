import { useEffect, useState } from 'react';
import { Users, Calendar, BookOpen } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import Button from '../../components/common/Button';
import { LoadingSpinner, EmptyState, Avatar } from '../../components/common/States';
import { formatDate } from '../../utils/formatters';

export default function InstructorClasses() {
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [curriculum, setCurriculum] = useState(null);

  useEffect(() => {
    api
      .get('/cohorts')
      .then((res) => setCohorts(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const openRoster = async (cohortId) => {
    const res = await api.get(`/cohorts/${cohortId}`);
    setDetail(res.data.data);
  };

  const openCurriculum = async (programmeId) => {
    const res = await api.get(`/programmes/${programmeId}`);
    setCurriculum(res.data.data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">My Assigned Classes</h1>
        <p className="mt-1 text-sm text-[#6B7299]">
          View your assigned cohorts, enrolled student rosters, and programme curricula.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : cohorts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No assigned cohorts"
          description="Once an administrator assigns you to a cohort, it will appear here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {cohorts.map((c) => (
            <div key={c._id} className="solven-card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#2B44CC]">{c.code}</span>
                  <h2 className="mt-1 font-heading text-lg font-bold text-[#18246A]">{c.name}</h2>
                  <p className="text-xs text-[#6B7299]">{c.programme?.title}</p>
                </div>
                <Badge tone={c.status === 'active' ? 'emerald' : 'blue'}>
                  {c.status.toUpperCase()}
                </Badge>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-[#3B4266]">
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#2B44CC]" />
                  {formatDate(c.startDate)} – {formatDate(c.endDate)}
                </p>
                <p className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#2B44CC]" />
                  {c.enrolledCount} / {c.capacity} enrolled students
                </p>
                <p className="text-[#6B7299]">{c.scheduleSummary}</p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E1E5FA] pt-4">
                <Button size="sm" variant="primary" onClick={() => openRoster(c._id)}>
                  <Users className="h-3.5 w-3.5" /> View Students
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openCurriculum(c.programme?._id)}
                >
                  <BookOpen className="h-3.5 w-3.5" /> Curriculum
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={`Enrolled Students — ${detail?.name || ''}`}
        size="lg"
      >
        {detail?.students?.length ? (
          <div className="divide-y divide-[#E1E5FA]">
            {detail.students.map((enr) => (
              <div key={enr._id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Avatar src={enr.student?.avatarUrl} name={enr.student?.fullName} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-[#18246A]">{enr.student?.fullName}</p>
                    <p className="text-xs text-[#6B7299]">{enr.student?.email}</p>
                  </div>
                </div>
                <Badge tone="emerald">{enr.progressPercentage || 0}% progress</Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#6B7299]">No approved students enrolled in this cohort yet.</p>
        )}
      </Modal>

      <Modal
        open={Boolean(curriculum)}
        onClose={() => setCurriculum(null)}
        title={`Curriculum — ${curriculum?.title || ''}`}
        size="lg"
      >
        <div className="space-y-3">
          {(curriculum?.modules || []).map((m) => (
            <div key={m._id} className="rounded-lg border border-[#E1E5FA] p-4">
              <span className="text-[11px] font-bold text-[#2B44CC]">Module {m.order}</span>
              <h4 className="font-heading text-sm font-bold text-[#18246A]">{m.title}</h4>
              <p className="mt-1 text-xs text-[#6B7299]">{m.summary}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
