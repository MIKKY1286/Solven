import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Calendar, Clock, Users, ArrowRight, BookOpen } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { LoadingSpinner, ErrorState } from '../../components/common/States';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function ProgrammeDetailPage({ fixedSlug }) {
  const params = useParams();
  const slug = fixedSlug || params.slug;
  const navigate = useNavigate();

  const [programme, setProgramme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/public/programmes/${slug}`)
      .then((res) => {
        if (active) setProgramme(res.data.data);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'Programme not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <LoadingSpinner label="Loading programme syllabus..." />;
  if (error || !programme) return <div className="solven-container py-16"><ErrorState message={error} /></div>;

  return (
    <div>
      <section className="bg-[#18246A] py-20 text-white">
        <div className="solven-container">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Badge tone="emerald">{programme.level}</Badge>
              <h1 className="mt-4 font-heading text-4xl font-extrabold text-white sm:text-5xl">
                {programme.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                {programme.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-5 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#F05A1F]" /> {programme.durationLabel}
                </span>
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#F05A1F]" />{' '}
                  {programme.modules?.length ? `${programme.modules.length} Modules` : 'Hands-on Syllabus'}
                </span>
                <span>• {programme.weeklyCommitment}</span>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl border border-white/10 bg-[#223289] p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Programme Tuition
                </p>
                <p className="mt-1 font-heading text-3xl font-extrabold text-white">
                  {formatCurrency(programme.fee, programme.currency)}
                </p>
                {programme.paymentOptions?.allowDeposit && programme.paymentOptions?.depositAmount > 0 && (
                  <p className="mt-1 text-xs text-[#F05A1F]">
                    Initial deposit option available from{' '}
                    {formatCurrency(programme.paymentOptions.depositAmount, programme.currency)}
                  </p>
                )}
                <Button
                  className="mt-6 w-full"
                  size="lg"
                  onClick={() => navigate(`/register?programme=${programme._id}`)}
                >
                  Apply for This Programme <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="solven-container grid gap-12 lg:grid-cols-12">
          {/* Curriculum */}
          <div className="lg:col-span-8">
            <h2 className="font-heading text-2xl font-extrabold text-[#18246A]">
              Learning Curriculum ({programme.modules?.length || 0} Modules)
            </h2>
            <p className="mt-2 text-sm text-[#6B7299]">
              Every module includes live instruction, reading materials, and practical exercises.
            </p>

            <div className="mt-6 space-y-4">
              {(programme.modules || []).length > 0 ? (
                (programme.modules || []).map((mod) => (
                  <div key={mod._id} className="solven-card p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="inline-block rounded bg-[#ECEFFF] px-2.5 py-0.5 text-xs font-bold text-[#2B44CC]">
                          Module {String(mod.order).padStart(2, '0')}
                        </span>
                        <h3 className="mt-2 font-heading text-lg font-bold text-[#18246A]">
                          {mod.title}
                        </h3>
                        {mod.summary && (
                          <p className="mt-1.5 text-sm text-[#6B7299]">{mod.summary}</p>
                        )}
                      </div>
                    </div>
                    {mod.objectives?.length > 0 && (
                      <ul className="mt-4 grid gap-2 border-t border-[#E1E5FA] pt-4 sm:grid-cols-2">
                        {mod.objectives.map((obj) => (
                          <li key={obj} className="flex items-start gap-2 text-xs text-[#3B4266]">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B44CC]" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              ) : (
                <div className="solven-card p-6 text-sm text-[#6B7299]">
                  Detailed week-by-week modules for <strong className="text-[#18246A]">{programme.title}</strong> are being finalised by our academic team. Review the technologies and learning outcomes on the right, or apply to reserve your cohort seat.
                </div>
              )}
            </div>
          </div>

          {/* Sidebar: Outcomes, Tech, Open Cohorts */}
          <div className="space-y-6 lg:col-span-4">
            <div className="solven-card p-6">
              <h3 className="font-heading text-base font-bold text-[#18246A]">Technologies</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {(programme.technologies || []).map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-[#E1E5FA] bg-[#F6F7FF] px-2.5 py-1 text-xs font-medium text-[#18246A]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="solven-card p-6">
              <h3 className="font-heading text-base font-bold text-[#18246A]">Learning Outcomes</h3>
              <ul className="mt-3 space-y-2.5">
                {(programme.outcomes || []).map((o) => (
                  <li key={o} className="flex items-start gap-2 text-sm text-[#3B4266]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2B44CC]" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="solven-card p-6">
              <h3 className="font-heading text-base font-bold text-[#18246A]">Upcoming Cohorts</h3>
              {programme.cohorts?.length ? (
                <div className="mt-4 space-y-4">
                  {programme.cohorts.map((c) => (
                    <div key={c._id} className="rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-heading text-sm font-bold text-[#18246A]">{c.name}</p>
                        <Badge tone="emerald">{c.availableSlots} slots</Badge>
                      </div>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-[#6B7299]">
                        <Calendar className="h-3.5 w-3.5 text-[#2B44CC]" />
                        Starts {formatDate(c.startDate)}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7299]">
                        <Users className="h-3.5 w-3.5 text-[#2B44CC]" />
                        Deadline: {formatDate(c.registrationDeadline)}
                      </p>
                      <Button
                        size="sm"
                        className="mt-3 w-full"
                        onClick={() => navigate(`/register?programme=${programme._id}&cohort=${c._id}`)}
                      >
                        Apply to {c.code}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#6B7299]">
                  New cohort dates will be published soon. Contact admissions for updates.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
