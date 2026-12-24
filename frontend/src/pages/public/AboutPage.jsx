import { useNavigate } from 'react-router-dom';
import { Target, ShieldCheck, Layers, Award, ArrowRight, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';
import IconBadge from '../../components/common/IconBadge';

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div>
      <section className="solven-hero-bg py-20">
        <div className="solven-container grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-block rounded-full bg-white/85 px-4 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F05A1F]">
              About SOLVENN
            </span>
            <h1 className="mt-4 font-heading text-4xl font-extrabold text-[#182046] sm:text-5xl">
              Engineering education built on structure, accountability, and real output.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#3B4266]">
              SOLVENN exists to transform committed learners into disciplined software engineers and product designers through
              cohort-based live instruction, rigorous curriculum standards, and practical software delivery.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-white/60 shadow-elevated">
              <img
                src="/images/about-campus.jpg"
                alt="SOLVENN instructors and Nigerian students discussing system architecture"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="solven-container grid items-start gap-12 lg:grid-cols-2">
          <div className="space-y-5 text-base leading-relaxed text-[#3B4266]">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
              Our Philosophy
            </p>
            <h2 className="font-heading text-3xl font-extrabold text-[#182046]">
              Designed like a real engineering team.
            </h2>
            <p>
              Technology education often fails learners in one of two ways: either it overwhelms them
              with unstructured self-paced videos and zero feedback, or it teaches outdated theory
              disconnected from modern production engineering.
            </p>
            <p>
              SOLVENN bridges this divide with an integrated academy operating system. From admission
              review and live Google Meet sessions to graded project reviews, attendance tracking,
              and verifiable digital certification, every step is intentionally structured.
            </p>
            <ul className="space-y-3 pt-2 text-sm text-[#182046]">
              {[
                'Separate payment verification and admission board approval',
                'Live interactive classes led by practising engineers and designers',
                'Structured 12-module curricula with graded practical assignments',
                'Publicly verifiable PDF certificates tied to academic metrics',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 font-medium">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2B44CC]" strokeWidth={2} />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {[
              { icon: Target, variant: 'indigo', title: 'Outcome-Driven', desc: 'Every curriculum module builds directly toward deployable engineering deliverables.' },
              { icon: Layers, variant: 'coral', title: 'Cohort Discipline', desc: 'Fixed intake timelines, live sessions, and structured milestones sustain momentum.' },
              { icon: ShieldCheck, variant: 'indigo', title: 'Quality Admissions', desc: 'Separate payment confirmation and admission approval preserve classroom quality.' },
              { icon: Award, variant: 'coral', title: 'Verifiable Credentials', desc: 'Every graduate certificate carries a unique ID verifiable publicly on SOLVENN.' },
            ].map((c) => (
              <div key={c.title} className="solven-card p-6">
                <IconBadge icon={c.icon} variant={c.variant} size="md" />
                <h3 className="mt-4 font-heading text-base font-bold text-[#182046]">{c.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6B7299]">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#E1E5FA] bg-white py-16">
        <div className="solven-container flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-2xl font-extrabold text-[#182046]">
              Explore all SOLVENN career tracks
            </h2>
            <p className="mt-1 text-sm text-[#6B7299]">
              Review detailed 12-module curricula and upcoming cohort start dates.
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate('/programmes')}>
            Explore Programmes <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
        </div>
      </section>
    </div>
  );
}
