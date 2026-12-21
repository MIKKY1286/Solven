import { useNavigate } from 'react-router-dom';
import { Code2, Server, CheckCircle2, Clock, BookOpen, ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import IconBadge from '../../components/common/IconBadge';
import { LoadingSpinner, ErrorState } from '../../components/common/States';
import { usePublicData } from '../../hooks/usePublicData';
import { formatCurrency } from '../../utils/formatters';

export default function ProgrammesPage() {
  const { data, loading, error, refetch } = usePublicData();
  const navigate = useNavigate();

  const programmes = data?.programmes || [];

  return (
    <div>
      <section className="solven-hero-bg py-20">
        <div className="solven-container grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-block rounded-full bg-white/85 px-4 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F05A1F]">
              SOLVENN Programmes
            </span>
            <h1 className="mt-4 font-heading text-4xl font-extrabold text-[#182046] sm:text-5xl">
              Structured training tracks built for modern software engineering.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#3B4266]">
              Choose a focused specialisation with live classes, curated learning materials, practical
              assignments, and direct architectural feedback from practising engineers.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-white/60 shadow-elevated">
              <img
                src="/images/programmes-hero.jpg"
                alt="Software engineer building web applications at SOLVENN"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="solven-container">
          {loading ? (
            <LoadingSpinner label="Loading programmes..." />
          ) : error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : (
            <div className="grid gap-8 lg:grid-cols-2">
              {programmes.map((prog) => {
                const isBackend = prog.slug?.includes('backend');
                const Icon = isBackend ? Server : Code2;

                return (
                  <div key={prog._id} className="solven-card flex flex-col justify-between p-8 transition hover:border-[#2B44CC]/35 hover:shadow-elevated">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <IconBadge icon={Icon} variant={isBackend ? 'coral' : 'indigo'} size="lg" />
                        <Badge tone={isBackend ? 'orange' : 'emerald'}>{prog.level}</Badge>
                      </div>

                      <h2 className="mt-5 font-heading text-2xl font-extrabold text-[#182046]">
                        {prog.title}
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-[#3B4266]">
                        {prog.description}
                      </p>

                      <div className="mt-5 flex flex-wrap gap-4 border-y border-[#E1E5FA] py-3.5 text-xs font-semibold text-[#6B7299]">
                        <span className="inline-flex items-center gap-1.5 text-[#182046]">
                          <Clock className="h-4 w-4 text-[#2B44CC]" strokeWidth={1.75} /> {prog.durationLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#182046]">
                          <BookOpen className="h-4 w-4 text-[#F05A1F]" strokeWidth={1.75} /> {prog.modules?.length || 12} Modules
                        </span>
                        <span>{prog.weeklyCommitment}</span>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {(prog.technologies || []).map((t) => (
                          <span
                            key={t}
                            className="rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] px-3 py-1 text-xs font-semibold text-[#2B44CC]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <ul className="mt-6 space-y-2">
                        {(prog.outcomes || []).map((o) => (
                          <li key={o} className="flex items-start gap-2 text-sm text-[#3B4266]">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" strokeWidth={1.75} />
                            <span>{o}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E1E5FA] pt-6">
                      <div>
                        <p className="text-xs text-[#6B7299]">Tuition Fee</p>
                        <p className="font-heading text-2xl font-extrabold text-[#182046]">
                          {formatCurrency(prog.fee, prog.currency)}
                        </p>
                      </div>
                      <div className="flex gap-2.5">
                        <Button
                          variant="secondary"
                          onClick={() => navigate(`/programmes/${prog.slug}`)}
                        >
                          Full Syllabus
                        </Button>
                        <Button onClick={() => navigate(`/register?programme=${prog._id}`)}>
                          Apply Now <ArrowRight className="h-4 w-4" strokeWidth={2} />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
