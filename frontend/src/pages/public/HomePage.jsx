import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import {
  ArrowRight,
  Code2,
  Server,
  Palette,
  CheckCircle2,
  Layers,
  Users,
  Briefcase,
  Compass,
  GitBranch,
  ChevronDown,
  CalendarDays,
  TrendingUp,
  Award,
  Video,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import IconBadge from '../../components/common/IconBadge';
import WaterRippleCanvas from '../../components/common/WaterRippleCanvas';
import { Avatar } from '../../components/common/States';
import { usePublicData } from '../../hooks/usePublicData';
import { formatCurrency } from '../../utils/formatters';
import { getProgrammeVisual } from '../../utils/programmeVisuals';

const WHY_SOLVEN = [
  {
    icon: Terminal,
    variant: 'indigo',
    title: 'Practical Learning',
    description: 'Every module pairs instructor-led engineering concepts with hands-on labs, code reviews, and production tooling.',
  },
  {
    icon: Layers,
    variant: 'coral',
    title: 'Structured Curriculum',
    description: 'A disciplined 12-module progression designed to move learners methodically from core principles to complex systems.',
  },
  {
    icon: Users,
    variant: 'indigo',
    title: 'Experienced Instructors',
    description: 'Learn directly from practising engineers and product designers who lead live sessions, grade submissions, and give direct feedback.',
  },
  {
    icon: GitBranch,
    variant: 'coral',
    title: 'Real-World Projects',
    description: 'Build deployable web applications, REST APIs, and database-backed software that demonstrate verifiable capability.',
  },
  {
    icon: Compass,
    variant: 'indigo',
    title: 'Guided Learning',
    description: 'Cohort accountability, live Google Meet sessions, attendance tracking, and structured assignment milestones.',
  },
  {
    icon: Briefcase,
    variant: 'coral',
    title: 'Career-Focused Development',
    description: 'Git workflows, security fundamentals, architecture reviews, and verifiable SOLVENN certification upon completion.',
  },
];

const JOURNEY_STEPS = [
  { step: '01', title: 'Explore Programmes', text: 'Compare our structured design & engineering tracks, review module syllabi, and check cohort schedules.' },
  { step: '02', title: 'Apply for Admission', text: 'Select your preferred programme and open cohort, then create your SOLVENN student account.' },
  { step: '03', title: 'Complete Payment', text: 'Pay securely through Paystack using full tuition, deposit, or configured instalment options.' },
  { step: '04', title: 'Get Approved', text: 'Our admissions board verifies your payment and approves your seat to maintain cohort quality.' },
  { step: '05', title: 'Start Learning', text: 'Access live Google Meet classes, curated learning materials, and your structured curriculum.' },
  { step: '06', title: 'Build Real Projects', text: 'Submit assignments, receive instructor feedback, and graduate with a verifiable certificate.' },
];

export default function HomePage() {
  const { data } = usePublicData();
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const [activeCurriculumTab, setActiveCurriculumTab] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    AOS.init({ duration: 550, once: true, offset: 60, easing: 'ease-out-cubic' });
  }, []);

  const programmes = data?.programmes || [];
  const instructors = data?.instructors || [];
  const testimonials = data?.testimonials || [];
  const faqs = data?.faqs || [];
  const cohorts = data?.cohorts || [];

  const activeProg = programmes[activeCurriculumTab] || programmes[0];

  return (
    <div>
      {/* SECTION 2: HERO — Interactive Pond Ripple Periwinkle Canvas + Full-Scale Studio Portrait */}
      <section ref={heroRef} className="solven-hero-bg relative overflow-hidden">
        <WaterRippleCanvas containerRef={heroRef} />
        <div className="solven-container relative">
          <div className="grid min-h-[580px] items-center gap-8 pt-10 lg:min-h-[650px] lg:grid-cols-12 lg:pt-6">
            {/* Left Column: Frosted Glass Hero Card */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="relative z-20 pb-8 lg:col-span-6 lg:py-16"
            >
              <div className="solven-glass-card p-8 sm:p-10">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F05A1F] shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-[#F05A1F]" />
                  SOLVENN • Learn. Build. Become.
                </span>

                <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight text-[#182046] sm:text-5xl">
                  Build the Skills.
                  <br />
                  <span className="text-[#2B44CC]">Shape Your Future.</span>
                </h1>

                <p className="mt-5 text-base leading-relaxed text-[#3B4266]">
                  Master modern product design and web development through structured, practical training designed to
                  help you turn your ambition in technology into real-world skills.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    variant="primary"
                    className="shadow-md shadow-[#F05A1F]/25"
                    onClick={() => navigate('/register')}
                  >
                    Apply for Admission
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="navy"
                    className="shadow-md shadow-[#2B44CC]/20"
                    onClick={() => navigate('/programmes')}
                  >
                    Explore Programmes
                  </Button>
                </div>

                <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#2B44CC]/15 pt-6">
                  <div>
                    <p className="font-heading text-xl font-extrabold text-[#182046]">
                      {programmes.length || 3} {(programmes.length || 3) === 1 ? 'Track' : 'Tracks'}
                    </p>
                    <p className="text-xs font-medium text-[#3B4266]">
                      {programmes.length > 0
                        ? programmes
                            .slice(0, 3)
                            .map((p) => p.title.replace(/\s+(Development|Design)$/i, ''))
                            .join(', ') + (programmes.length > 3 ? ` +${programmes.length - 3}` : '')
                        : 'UI/UX, Frontend & Backend'}
                    </p>
                  </div>
                  <div>
                    <p className="font-heading text-xl font-extrabold text-[#182046]">12 Modules</p>
                    <p className="text-xs font-medium text-[#3B4266]">Structured per track</p>
                  </div>
                  <div>
                    <p className="font-heading text-xl font-extrabold text-[#182046]">Live Meet</p>
                    <p className="text-xs font-medium text-[#3B4266]">Instructor-led</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Large Full-Height Nigerian Student Studio Portrait + Signature Floating Badges */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="relative flex h-full items-end justify-center self-end lg:col-span-6"
            >
              <div className="relative w-full">
                <div className="h-[440px] w-full overflow-hidden rounded-t-[32px] sm:h-[520px] lg:h-[630px] lg:rounded-none">
                  <img
                    src="/images/hero-student.jpg"
                    alt="Nigerian software engineering student at SOLVENN holding laptop and notebooks"
                    className="h-full w-full object-cover object-[76%_12%]"
                  />
                </div>

                {/* Signature Dashed White Floating Card */}
                <div className="absolute bottom-8 left-2 z-20 flex items-center gap-3.5 rounded-2xl border-2 border-dashed border-[#2B44CC]/60 bg-white px-5 py-4 shadow-elevated sm:bottom-14 sm:-left-6">
                  <IconBadge icon={CalendarDays} variant="solidIndigo" size="lg" />
                  <div>
                    <p className="font-heading text-xl font-extrabold leading-none text-[#182046]">
                      {cohorts.length > 0 ? `${cohorts[0].availableSlots} Seats` : 'Live Cohorts'}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#6B7299]">
                      {cohorts.length > 0 ? cohorts[0].name : 'Guided Engineering Training'}
                    </p>
                  </div>
                </div>

                {/* Signature Floating Coral Orange Analytics Icon */}
                <div className="absolute right-3 top-1/2 z-20 -translate-y-1/2">
                  <IconBadge
                    icon={TrendingUp}
                    variant="solidCoral"
                    size="lg"
                    className="!h-14 !w-14 shadow-lg shadow-[#F05A1F]/35"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 3: ABOUT SOLVENN — Rich Editorial Photography + Mission */}
      <section className="border-b border-[#E1E5FA] bg-white py-20 lg:py-24">
        <div className="solven-container">
          <div className="grid items-center gap-12 lg:grid-cols-12" data-aos="fade-up">
            <div className="relative lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-[#E1E5FA] shadow-elevated">
                <img
                  src="/images/about-academy.jpg"
                  alt="Nigerian software engineers collaborating at SOLVENN"
                  className="aspect-[4/3] w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
              <div className="absolute -bottom-5 right-4 hidden items-center gap-3 rounded-2xl border border-[#E1E5FA] bg-white px-5 py-3.5 shadow-elevated sm:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F05A1F]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-heading text-sm font-extrabold text-[#182046]">
                    Structured Cohort Standard
                  </p>
                  <p className="text-xs text-[#6B7299]">Admissions reviewed per intake</p>
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
                About SOLVENN
              </p>
              <h2 className="font-heading text-3xl font-extrabold leading-tight text-[#182046] sm:text-4xl">
                Built like a modern engineering organization, not a passive video library.
              </h2>
              <p className="text-base leading-relaxed text-[#3B4266]">
                SOLVENN is a dedicated technology education academy committed to closing the gap
                between watching tutorials and engineering dependable software in production.
              </p>
              <p className="text-base leading-relaxed text-[#3B4266]">
                Every cohort combines live instructor-led classes, structured weekly modules,
                graded practical assignments, attendance accountability, and direct architectural
                feedback—all unified inside a purpose-built learning management ecosystem.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button variant="navy" onClick={() => navigate('/about')}>
                  Our Mission & Methodology <ArrowRight className="h-4 w-4" />
                </Button>
                <Link
                  to="/curriculum"
                  className="text-sm font-bold text-[#2B44CC] hover:text-[#F05A1F]"
                >
                  Inspect Full Syllabi →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: PROGRAMMES — Visual Editorial Track Cards */}
      <section className="py-20 lg:py-24" id="programmes">
        <div className="solven-container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end" data-aos="fade-up">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
                Core Programmes
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#182046] sm:text-4xl">
                Focused tracks engineered for depth and real-world readiness.
              </h2>
            </div>
            <Link to="/programmes" className="text-sm font-bold text-[#2B44CC] hover:text-[#F05A1F]">
              Compare all programmes →
            </Link>
          </div>

          <div className={`mt-12 grid gap-8 ${programmes.length === 0 || programmes.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
            {programmes.length > 0
              ? programmes.map((prog, idx) => {
                  const { icon: Icon, coverImg } = getProgrammeVisual(prog);

                  return (
                    <div
                      key={prog._id}
                      data-aos="fade-up"
                      data-aos-delay={idx * 80}
                      className="solven-card group flex flex-col justify-between overflow-hidden transition hover:-translate-y-1 hover:border-[#2B44CC]/40 hover:shadow-elevated"
                    >
                      <div>
                        {/* Editorial Header Photograph */}
                        <div className="relative h-60 w-full overflow-hidden bg-[#18246A]">
                          <img
                            src={coverImg}
                            alt={prog.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#18246A]/85 via-[#18246A]/20 to-transparent" />
                          <div className="absolute left-5 top-5 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#182046] shadow-sm">
                              <Icon className="h-3.5 w-3.5 text-[#2B44CC]" />
                              {prog.durationLabel}
                            </span>
                          </div>
                          <div className="absolute bottom-5 left-5 right-5">
                            <h3 className="font-heading text-2xl font-extrabold text-white">
                              {prog.title}
                            </h3>
                          </div>
                        </div>

                        <div className="p-7">
                          <p className="text-sm leading-relaxed text-[#3B4266]">
                            {prog.shortDescription}
                          </p>

                          <div className="mt-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7299]">
                              Technologies Covered
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {(prog.technologies || []).map((tech) => (
                                <span
                                  key={tech}
                                  className="rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] px-3 py-1 text-xs font-semibold text-[#2B44CC]"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-6">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7299]">
                              Key Learning Outcomes
                            </p>
                            <ul className="mt-2.5 space-y-2">
                              {(prog.outcomes || []).slice(0, 4).map((out) => (
                                <li key={out} className="flex items-start gap-2 text-sm text-[#3B4266]">
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" />
                                  <span>{out}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E1E5FA] bg-[#F6F7FF]/60 px-7 py-5">
                        <div>
                          <p className="text-xs text-[#6B7299]">Programme Tuition</p>
                          <p className="font-heading text-xl font-extrabold text-[#182046]">
                            {formatCurrency(prog.fee, prog.currency)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => navigate(`/programmes/${prog.slug}`)}
                          >
                            View Details
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => navigate(`/register?programme=${prog._id}`)}
                          >
                            Register Now
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              : [
                  {
                    slug: 'ui-ux-design',
                    title: 'UI/UX Design',
                    cover: '/images/programme-uiux.jpg',
                    icon: Palette,
                    desc: 'Master the art of designing beautiful, user-friendly digital experiences with Figma, prototyping, and design systems.',
                    tech: ['Figma', 'FigJam', 'Design Systems', 'Prototyping', 'Wireframing', 'Usability Testing'],
                    outcomes: [
                      'Conduct user research, personas, and journey mapping',
                      'Design responsive web & mobile interfaces in Figma',
                      'Build interactive prototypes and a standout portfolio',
                    ],
                  },
                  {
                    slug: 'frontend-development',
                    title: 'Frontend Development',
                    cover: '/images/programme-frontend.jpg',
                    icon: Code2,
                    desc: 'Learn how to build modern, responsive and interactive websites using industry-standard frontend technologies.',
                    tech: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'REST APIs', 'Git & GitHub'],
                    outcomes: [
                      'Build responsive, accessible production interfaces',
                      'Engineer modular React & Tailwind CSS applications',
                      'Integrate live REST APIs and deploy real projects',
                    ],
                  },
                  {
                    slug: 'backend-development',
                    title: 'Backend Development',
                    cover: '/images/programme-backend.jpg',
                    icon: Server,
                    desc: 'Learn how to develop server-side applications, APIs, databases and secure application systems.',
                    tech: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Auth & RBAC', 'API Security', 'Deployment'],
                    outcomes: [
                      'Architect scalable Node.js & Express.js REST APIs',
                      'Design relational and document schemas in MongoDB',
                      'Implement authentication, security, and cloud deployments',
                    ],
                  },
                ].map((track) => {
                  const Icon = track.icon;
                  return (
                    <div
                      key={track.slug}
                      className="solven-card group flex flex-col justify-between overflow-hidden transition hover:-translate-y-1 hover:shadow-elevated"
                    >
                      <div>
                        <div className="relative h-60 w-full overflow-hidden bg-[#18246A]">
                          <img
                            src={track.cover}
                            alt={track.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#18246A]/85 via-[#18246A]/20 to-transparent" />
                          <div className="absolute left-5 top-5">
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#182046]">
                              <Icon className="h-3.5 w-3.5 text-[#2B44CC]" /> 12 Structured Modules
                            </span>
                          </div>
                          <div className="absolute bottom-5 left-5">
                            <h3 className="font-heading text-2xl font-extrabold text-white">
                              {track.title}
                            </h3>
                          </div>
                        </div>
                        <div className="p-7">
                          <p className="text-sm leading-relaxed text-[#3B4266]">{track.desc}</p>
                          <div className="mt-5 flex flex-wrap gap-2">
                            {track.tech.map((t) => (
                              <span
                                key={t}
                                className="rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] px-3 py-1 text-xs font-semibold text-[#2B44CC]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                          <ul className="mt-5 space-y-2">
                            {track.outcomes.map((o) => (
                              <li key={o} className="flex items-start gap-2 text-sm text-[#3B4266]">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" />
                                <span>{o}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E1E5FA] bg-[#F6F7FF]/60 px-7 py-5">
                        <span className="text-xs font-semibold text-[#6B7299]">
                          Live cohort dates & fees via Admissions API
                        </span>
                        <Button size="sm" onClick={() => navigate('/register')}>
                          Apply Now
                        </Button>
                      </div>
                    </div>
                  );
                })}
          </div>
        </div>
      </section>

      {/* SECTION 5: WHY SOLVENN — Paired with Live Student Experience Photo */}
      <section className="border-y border-[#E1E5FA] bg-white py-20 lg:py-24">
        <div className="solven-container">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5" data-aos="fade-up">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
                Why Choose SOLVENN
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#182046] sm:text-4xl">
                An academic standard built around measurable engineering outcomes.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#6B7299]">
                Attend live Google Meet classes from anywhere, access curated repository materials,
                and get personalized grading and architectural feedback from practising engineers.
              </p>

              <div className="relative mt-7 overflow-hidden rounded-3xl border border-[#E1E5FA] shadow-elevated">
                <img
                  src="/images/live-cohort.jpg"
                  alt="Nigerian student attending live SOLVENN coding session"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-xl bg-[#18246A]/90 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm">
                  <Video className="h-4 w-4 text-[#F05A1F]" /> Interactive Live Google Meet Sessions
                </div>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {WHY_SOLVEN.map((item, idx) => (
                <div
                  key={item.title}
                  data-aos="fade-up"
                  data-aos-delay={idx * 45}
                  className="rounded-2xl border border-[#E1E5FA] bg-[#F6F7FF] p-6 transition hover:bg-white hover:shadow-card"
                >
                  <IconBadge icon={item.icon} variant={item.variant} size="md" />
                  <h3 className="mt-4 font-heading text-base font-bold text-[#182046]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6B7299]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: HOW IT WORKS */}
      <section className="bg-[#18246A] py-20 text-white">
        <div className="solven-container">
          <div className="max-w-2xl" data-aos="fade-up">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
              How It Works
            </p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold text-white sm:text-4xl">
              Your structured path from applicant to production developer.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {JOURNEY_STEPS.map((s, idx) => (
              <div
                key={s.step}
                data-aos="fade-up"
                data-aos-delay={idx * 50}
                className="rounded-2xl border border-white/15 bg-[#223289]/70 p-6 backdrop-blur-sm"
              >
                <span className="inline-block rounded-lg bg-[#F05A1F] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-white">
                  STEP {s.step}
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C7CEFC]">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: CURRICULUM PREVIEW */}
      {programmes.length > 0 && (
        <section className="py-20">
          <div className="solven-container">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end" data-aos="fade-up">
              <div className="max-w-2xl">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
                  Curriculum Preview
                </p>
                <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#182046] sm:text-4xl">
                  Structured module-by-module mastery.
                </h2>
              </div>

              <div className="inline-flex rounded-xl border border-[#E1E5FA] bg-white p-1 shadow-sm">
                {programmes.map((p, idx) => (
                  <button
                    key={p._id}
                    onClick={() => setActiveCurriculumTab(idx)}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                      activeCurriculumTab === idx
                        ? 'bg-[#2B44CC] text-white'
                        : 'text-[#6B7299] hover:text-[#182046]'
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            {activeProg && (
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-aos="fade-up">
                {(activeProg.modules || []).length > 0
                  ? (activeProg.modules || []).slice(0, 6).map((mod) => (
                      <div key={mod._id || mod.order} className="solven-card p-5">
                        <span className="inline-block rounded-lg bg-[#ECEFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#2B44CC]">
                          Module {String(mod.order).padStart(2, '0')}
                        </span>
                        <h3 className="mt-3 font-heading text-base font-bold text-[#182046]">
                          {mod.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#6B7299]">{mod.summary}</p>
                      </div>
                    ))
                  : (activeProg.outcomes || []).slice(0, 6).map((outcome, i) => (
                      <div key={outcome} className="solven-card p-5">
                        <span className="inline-block rounded-lg bg-[#ECEFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#2B44CC]">
                          Focus Area {String(i + 1).padStart(2, '0')}
                        </span>
                        <h3 className="mt-3 font-heading text-base font-bold text-[#182046]">
                          {outcome}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#6B7299]">
                          Covered through instructor-led sessions and hands-on studio projects.
                        </p>
                      </div>
                    ))}
              </div>
            )}

            <div className="mt-8 text-center">
              <Button variant="secondary" onClick={() => navigate('/curriculum')}>
                Explore Full 12-Module Curricula <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 8: INSTRUCTORS */}
      <section className="border-y border-[#E1E5FA] bg-white py-20">
        <div className="solven-container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end" data-aos="fade-up">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
                Our Faculty
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#182046]">
                Learn from practising engineers and designers.
              </h2>
            </div>
            <Link to="/instructors" className="text-sm font-bold text-[#2B44CC] hover:text-[#F05A1F]">
              Meet all instructors →
            </Link>
          </div>

          {instructors.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {instructors.slice(0, 3).map((inst) => (
                <div key={inst._id} className="solven-card p-6">
                  <div className="flex items-center gap-4">
                    <Avatar src={inst.avatarUrl} name={inst.fullName} size="lg" />
                    <div>
                      <h3 className="font-heading text-base font-bold text-[#182046]">
                        {inst.fullName}
                      </h3>
                      <p className="text-xs font-bold text-[#F05A1F]">
                        {inst.professionalTitle}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#6B7299]">{inst.bio}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(inst.expertise || []).slice(0, 4).map((skill) => (
                      <Badge key={skill} tone="emerald">{skill}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-[#2B44CC]/30 bg-[#F6F7FF] p-8 text-center">
              <p className="text-sm text-[#6B7299]">
                Published instructor profiles appear here automatically once approved and published
                by SOLVENN administration.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 9: TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="py-20">
          <div className="solven-container">
            <div className="max-w-2xl" data-aos="fade-up">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">
                Learner Stories
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#182046]">
                Verified reflections from SOLVENN learners.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <div key={t._id} className="solven-card flex flex-col justify-between p-6">
                  <p className="text-sm leading-relaxed text-[#3B4266]">"{t.quote}"</p>
                  <div className="mt-6 flex items-center gap-3 border-t border-[#E1E5FA] pt-4">
                    <Avatar src={t.avatarUrl} name={t.authorName} size="sm" />
                    <div>
                      <p className="text-xs font-bold text-[#182046]">{t.authorName}</p>
                      <p className="text-[11px] text-[#6B7299]">
                        {t.authorRole || t.programmeTitle}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 10: FAQ */}
      <section className="border-t border-[#E1E5FA] bg-white py-20">
        <div className="solven-container">
          <div className="mx-auto max-w-3xl">
            <div className="text-center" data-aos="fade-up">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#F05A1F]">FAQs</p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#182046]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-10 divide-y divide-[#E1E5FA] rounded-2xl border border-[#E1E5FA] bg-white shadow-card">
              {faqs.slice(0, 5).map((faq, idx) => (
                <div key={faq._id || idx}>
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-heading text-sm font-bold text-[#182046]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#6B7299] transition-transform ${
                        openFaq === idx ? 'rotate-180 text-[#F05A1F]' : ''
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-[#6B7299]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 text-center">
              <Link to="/faqs" className="text-sm font-bold text-[#2B44CC] hover:text-[#F05A1F]">
                View all frequently asked questions →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 11: FINAL CTA */}
      <section className="py-20">
        <div className="solven-container">
          <div className="solven-hero-bg rounded-[28px] border border-white/60 px-8 py-14 text-center shadow-elevated sm:px-14">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-[#2B44CC]">
              <Award className="h-3.5 w-3.5 text-[#F05A1F]" /> Begin Your Journey
            </span>
            <h2 className="mx-auto mt-4 max-w-2xl font-heading text-3xl font-extrabold text-[#182046] sm:text-4xl">
              Ready to learn systematically, build real software, and become job-ready?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#3B4266]">
              Applications are reviewed per cohort. Choose your track, secure your seat, and join
              live instructor-led engineering training at SOLVENN.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Button size="lg" variant="primary" onClick={() => navigate('/register')}>
                Apply for Admission <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="navy" onClick={() => navigate('/contact')}>
                Speak with Admissions
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
