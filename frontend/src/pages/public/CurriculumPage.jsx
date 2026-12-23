import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { usePublicData } from '../../hooks/usePublicData';
import Button from '../../components/common/Button';
import { LoadingSpinner, ErrorState } from '../../components/common/States';

export default function CurriculumPage() {
  const { data, loading, error, refetch } = usePublicData();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const navigate = useNavigate();

  const programmes = data?.programmes || [];
  const activeProg = programmes[selectedIdx] || programmes[0];

  return (
    <div>
      <section className="bg-[#18246A] py-20 text-white">
        <div className="solven-container">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F05A1F]">
            Learning Curriculum
          </p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold text-white">
            Every module designed for engineering clarity.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Explore the full syllabus for Frontend Development and Backend Development—continuously
            maintained by SOLVENN's academic team.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="solven-container">
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E1E5FA] pb-6">
                <div className="flex flex-wrap gap-2">
                  {programmes.map((p, idx) => (
                    <button
                      key={p._id}
                      onClick={() => setSelectedIdx(idx)}
                      className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                        selectedIdx === idx
                          ? 'bg-[#18246A] text-white'
                          : 'border border-[#E1E5FA] bg-white text-[#3B4266] hover:bg-slate-50'
                      }`}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
                {activeProg && (
                  <Button onClick={() => navigate(`/register?programme=${activeProg._id}`)}>
                    Enrol in {activeProg.title} <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {activeProg && (
                <div className="mt-8 grid gap-5 md:grid-cols-2">
                  {(activeProg.modules || []).length > 0
                    ? (activeProg.modules || []).map((mod) => (
                        <div key={mod._id} className="solven-card p-6">
                          <span className="inline-block rounded bg-[#ECEFFF] px-2.5 py-0.5 text-xs font-bold text-[#2B44CC]">
                            Module {String(mod.order).padStart(2, '0')}
                          </span>
                          <h3 className="mt-3 font-heading text-lg font-bold text-[#18246A]">
                            {mod.title}
                          </h3>
                          <p className="mt-1.5 text-sm text-[#6B7299]">{mod.summary}</p>
                          {mod.objectives?.length > 0 && (
                            <ul className="mt-4 space-y-1.5 border-t border-[#E1E5FA] pt-3">
                              {mod.objectives.map((o) => (
                                <li key={o} className="flex items-start gap-2 text-xs text-[#3B4266]">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B44CC]" />
                                  <span>{o}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    : (activeProg.outcomes || []).map((outcome, idx) => (
                        <div key={outcome} className="solven-card p-6">
                          <span className="inline-block rounded bg-[#ECEFFF] px-2.5 py-0.5 text-xs font-bold text-[#2B44CC]">
                            Focus Area {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h3 className="mt-3 font-heading text-lg font-bold text-[#18246A]">
                            {outcome}
                          </h3>
                          <p className="mt-1.5 text-sm text-[#6B7299]">
                            Practical studio workshops, mentor critiques, and portfolio deliverables.
                          </p>
                        </div>
                      ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
