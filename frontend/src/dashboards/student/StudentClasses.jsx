import { useEffect, useState } from 'react';
import { Video, Calendar, Clock, ExternalLink } from 'lucide-react';
import { GoogleMeetIcon } from '../../components/common/BrandIcons';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { LoadingSpinner, EmptyState } from '../../components/common/States';
import { formatDate } from '../../utils/formatters';

export default function StudentClasses() {
  const [tab, setTab] = useState('upcoming');
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/classes', { params: { timeframe: tab } })
      .then((res) => setSessions(res.data.data || []))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Class Schedule</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Join your live instructor-led Google Meet classes and review past sessions.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E1E5FA] bg-white p-1">
          {['upcoming', 'past'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold capitalize transition ${
                tab === t ? 'bg-[#18246A] text-white' : 'text-[#6B7299] hover:text-[#18246A]'
              }`}
            >
              {t} Classes
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={Video}
          title={`No ${tab} classes`}
          description="Your cohort's scheduled live sessions will appear here automatically."
        />
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => (
            <div key={s._id} className="solven-card flex flex-wrap items-center justify-between gap-4 p-6">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={s.status === 'cancelled' ? 'red' : 'emerald'}>
                    {s.status.toUpperCase()}
                  </Badge>
                  <span className="text-xs font-semibold text-[#6B7299]">{s.cohort?.name}</span>
                </div>
                <h3 className="font-heading text-lg font-bold text-[#18246A]">{s.title}</h3>
                {s.description && <p className="text-sm text-[#6B7299]">{s.description}</p>}
                <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#3B4266]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#2B44CC]" /> {formatDate(s.scheduledDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#2B44CC]" /> {s.startTime} ({s.durationMinutes} mins)
                  </span>
                  <span>Instructor: {s.instructor?.fullName}</span>
                </div>
              </div>

              {s.status !== 'cancelled' && s.meetLink && (
                <a href={s.meetLink} target="_blank" rel="noreferrer">
                  <Button variant="secondary" className="!border-[#2B44CC]/25 hover:!bg-[#ECEFFF]">
                    <GoogleMeetIcon className="h-4 w-4" /> Join Google Meet <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
