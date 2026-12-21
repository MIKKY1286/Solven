import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, BookOpen } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import { LoadingSpinner, ErrorState, EmptyState } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';

export default function StudentProgramme() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingMod, setSavingMod] = useState('');
  const toast = useToast();

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/enrollments/me');
      setEnrollments(res.data.data || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleModule = async (enrollmentId, moduleId) => {
    try {
      setSavingMod(moduleId);
      const res = await api.patch(`/enrollments/${enrollmentId}/progress`, { moduleId });
      const updated = res.data.data;
      setEnrollments((prev) =>
        prev.map((e) =>
          e._id === enrollmentId
            ? {
                ...e,
                completedModules: updated.completedModules,
                progressPercentage: updated.progressPercentage,
              }
            : e
        )
      );
      toast.success('Progress saved.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingMod('');
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!enrollments.length) return <EmptyState icon={BookOpen} title="No enrolled programmes" />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">My Programme</h1>
        <p className="mt-1 text-sm text-[#6B7299]">
          Track your curriculum modules and mark lessons completed as you progress.
        </p>
      </div>

      {enrollments.map((enr) => {
        const completedSet = new Set((enr.completedModules || []).map(String));
        return (
          <div key={enr._id} className="space-y-5">
            <div className="solven-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Badge tone="emerald">{enr.cohort?.name}</Badge>
                  <h2 className="mt-2 font-heading text-xl font-extrabold text-[#18246A]">
                    {enr.programme?.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#6B7299]">{enr.programme?.shortDescription}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase text-[#6B7299]">Completion</p>
                  <p className="font-heading text-2xl font-extrabold text-[#2B44CC]">
                    {enr.progressPercentage}%
                  </p>
                </div>
              </div>
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#2B44CC] transition-all duration-300"
                  style={{ width: `${enr.progressPercentage || 0}%` }}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {(enr.modules || []).map((mod) => {
                const done = completedSet.has(String(mod._id));
                return (
                  <div
                    key={mod._id}
                    className={`solven-card p-5 transition ${
                      done ? 'border-[#2B44CC]/35 bg-[#ECEFFF]/20' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2B44CC]">
                          Module {String(mod.order).padStart(2, '0')}
                        </span>
                        <h3 className="mt-1 font-heading text-base font-bold text-[#18246A]">
                          {mod.title}
                        </h3>
                      </div>
                      <button
                        disabled={savingMod === mod._id}
                        onClick={() => toggleModule(enr._id, mod._id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          done
                            ? 'bg-[#2B44CC] text-white'
                            : 'border border-[#E1E5FA] bg-white text-[#3B4266] hover:bg-slate-50'
                        }`}
                      >
                        {done ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                          </>
                        ) : (
                          <>
                            <Circle className="h-3.5 w-3.5" /> Mark Done
                          </>
                        )}
                      </button>
                    </div>
                    {mod.summary && <p className="mt-2 text-xs text-[#6B7299]">{mod.summary}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
