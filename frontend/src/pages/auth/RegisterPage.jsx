import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  User,
  BookOpen,
  CalendarDays,
  Lock,
  CreditCard,
  FileCheck2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  Clock,
  Users,
  Copy,
  Check,
  Code2,
  Server,
  RefreshCw,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import IconBadge from '../../components/common/IconBadge';
import { Avatar } from '../../components/common/States';
import { InputField, TextareaField } from '../../components/forms/FormControls';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';
import { getProgrammeVisual } from '../../utils/programmeVisuals';
import { APPLICATION_STATUS_META } from '../../constants';

const STEPS = [
  { num: 1, label: 'Personal Details', short: 'Details', desc: 'Your name, email & contact info', icon: User },
  { num: 2, label: 'Programme Track', short: 'Programme', desc: 'Choose your specialisation track', icon: BookOpen },
  { num: 3, label: 'Cohort Intake', short: 'Cohort', desc: 'Pick dates & available seats', icon: CalendarDays },
  { num: 4, label: 'Account Security', short: 'Account', desc: 'Secure account credentials', icon: Lock },
  { num: 5, label: 'Tuition Payment', short: 'Payment', desc: 'Paystack checkout & plan', icon: CreditCard },
  { num: 6, label: 'Confirmation', short: 'Confirmed', desc: 'Application reference & status', icon: FileCheck2 },
];

function getPasswordStrength(pw = '') {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-red-500', text: 'text-red-600' };
  if (score === 2) return { score, label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600' };
  if (score === 3) return { score, label: 'Strong', color: 'bg-[#2B44CC]', text: 'text-[#2B44CC]' };
  return { score, label: 'Very Strong', color: 'bg-emerald-600', text: 'text-emerald-700' };
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, registerWithEmail, refreshProfile, isFirebaseClientConfigured } = useAuth();

  const [step, setStep] = useState(1);
  const [programmes, setProgrammes] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [loadingInit, setLoadingInit] = useState(true);
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    avatarUrl: user?.avatarUrl || '',
    motivation: '',
    programmeId: searchParams.get('programme') || '',
    cohortId: searchParams.get('cohort') || '',
    paymentPlan: 'full',
    password: '',
    confirmPassword: '',
  });

  const [createdApplication, setCreatedApplication] = useState(null);
  const [verifiedPayment, setVerifiedPayment] = useState(null);
  const verifiedRef = useRef('');

  const loadPublicCatalogue = async () => {
    try {
      setLoadingInit(true);
      setApiError('');
      const res = await api.get('/public/home');
      const d = res.data.data;
      setProgrammes(d.programmes || []);
      setCohorts(d.cohorts || []);
      setPaymentInstructions(d.payment?.paymentInstructions || '');
    } catch (err) {
      setApiError(
        err?.response?.data?.message ||
          'Unable to reach the SOLVENN backend API. Start the backend server (`npm run dev:backend`) and seed programmes (`npm run seed`).'
      );
    } finally {
      setLoadingInit(false);
    }
  };

  useEffect(() => {
    loadPublicCatalogue();
  }, []);

  // Handle Paystack callback redirect (?payment_ref=SOLPAY-...) — strictly once per reference
  useEffect(() => {
    const payRef = searchParams.get('payment_ref') || searchParams.get('reference');
    if (!payRef || !user?._id || verifiedRef.current === payRef) return;

    verifiedRef.current = payRef;
    setStep(6);
    setSubmitting(true);

    api
      .get(`/payments/verify/${encodeURIComponent(payRef)}`)
      .then(async (res) => {
        setVerifiedPayment(res.data.data);
        const appsRes = await api.get('/applications/me');
        const latestApp = appsRes.data.data?.[0] || null;
        setCreatedApplication(latestApp);
        if (latestApp) {
          setForm((prev) => ({
            ...prev,
            fullName: latestApp.fullName || prev.fullName,
            email: latestApp.email || prev.email,
            phone: latestApp.phone || prev.phone,
            programmeId: latestApp.programme?._id || latestApp.programme || prev.programmeId,
            cohortId: latestApp.cohort?._id || latestApp.cohort || prev.cohortId,
            paymentPlan: latestApp.paymentPlan || prev.paymentPlan,
          }));
        }
        await refreshProfile();
        toast.success('Payment verified! Your application is now pending admissions review.');
      })
      .catch((err) => {
        toast.error(extractApiError(err, 'Could not verify payment reference.'));
      })
      .finally(() => setSubmitting(false));
  }, [searchParams, user?._id, refreshProfile, toast]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
        avatarUrl: prev.avatarUrl || user.avatarUrl || '',
      }));
    }
  }, [user]);

  const selectedProgramme = programmes.find((p) => p._id === form.programmeId);
  const filteredCohorts = cohorts.filter(
    (c) => String(c.programme?._id || c.programme) === String(form.programmeId)
  );
  const selectedCohort = filteredCohorts.find((c) => c._id === form.cohortId);

  const effectiveFee =
    selectedCohort?.feeOverride != null ? selectedCohort.feeOverride : selectedProgramme?.fee || 0;

  const effectiveDeposit =
    selectedCohort?.depositOverride != null
      ? selectedCohort.depositOverride
      : selectedProgramme?.paymentOptions?.depositAmount || Math.round(effectiveFee * 0.5);

  const instalmentCount = selectedProgramme?.paymentOptions?.instalmentCount || 2;
  const instalmentAmount = Math.ceil(effectiveFee / instalmentCount);

  const payableNow =
    form.paymentPlan === 'deposit'
      ? effectiveDeposit
      : form.paymentPlan === 'instalment'
      ? instalmentAmount
      : effectiveFee;

  const pwStrength = getPasswordStrength(form.password);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validateStep = (targetStep) => {
    const errs = {};
    if (targetStep === 1) {
      if (form.fullName.trim().length < 2) errs.fullName = 'Please enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        errs.email = 'Please enter a valid email address.';
      }
      if (form.phone.trim().length < 7) errs.phone = 'Please enter a valid phone number.';
    }
    if (targetStep === 2 && !form.programmeId) {
      errs.programmeId = 'Select a programme track to continue.';
    }
    if (targetStep === 3 && !form.cohortId) {
      errs.cohortId = 'Select an open cohort intake to continue.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length) {
      toast.error(Object.values(errs)[0]);
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToStep = (target) => {
    if (target < step && step < 6) {
      setStep(target);
    }
  };

  const handleCreateAccountAndApplication = async () => {
    const errs = {};
    if (!user) {
      if (!form.password || form.password.length < 8) {
        errs.password = 'Password must be at least 8 characters.';
      }
      if (form.password !== form.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match.';
      }
    }
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0]);
      return;
    }

    try {
      setSubmitting(true);
      if (!user) {
        await registerWithEmail({
          email: form.email.trim(),
          password: form.password,
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          avatarUrl: form.avatarUrl.trim(),
        });
      }

      const appRes = await api.post('/applications', {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        avatarUrl: form.avatarUrl.trim(),
        programmeId: form.programmeId,
        cohortId: form.cohortId,
        paymentPlan: form.paymentPlan,
        motivation: form.motivation.trim(),
      });

      setCreatedApplication(appRes.data.data);
      await refreshProfile();
      toast.success('Application registered! Complete tuition payment via Paystack.');
      setStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(extractApiError(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayWithPaystack = async () => {
    if (!createdApplication?._id) {
      toast.error('Application record not found.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await api.post('/payments/initialize', {
        applicationId: createdApplication._id,
        paymentType: form.paymentPlan,
        callbackUrl: `${window.location.origin}/register`,
      });
      const authUrl = res.data.data?.authorizationUrl;
      if (authUrl) {
        window.location.href = authUrl;
      } else {
        toast.error('Paystack authorization URL was not returned.');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to initialize Paystack payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const copyReference = () => {
    if (!createdApplication?.referenceCode) return;
    navigator.clipboard.writeText(createdApplication.referenceCode);
    setCopiedRef(true);
    toast.success('Application reference copied.');
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const progressPct = Math.round(((step - 1) / (STEPS.length - 1)) * 100);

  return (
    <div className="solven-hero-bg min-h-[calc(100vh-5rem)] py-10 lg:py-14">
      <div className="solven-container">
        {/* Top Page Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F05A1F] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#F05A1F]" />
            SOLVENN Cohort Admissions
          </span>
          <h1 className="mt-3.5 font-heading text-3xl font-extrabold text-[#182046] sm:text-4xl">
            Apply for Admission
          </h1>
          <p className="mt-2 text-sm text-[#3B4266] sm:text-base">
            Complete your application in 6 guided steps. Payment confirmation and admissions review
            are verified transparently.
          </p>
        </div>

        {/* Mobile Compact Progress Bar */}
        <div className="mx-auto mt-6 max-w-5xl lg:hidden">
          <div className="rounded-2xl border border-white/70 bg-white/80 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs font-bold text-[#182046]">
              <span>
                Step {step} of {STEPS.length}: {STEPS[step - 1].label}
              </span>
              <span className="text-[#2B44CC]">{progressPct}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E1E5FA]">
              <div
                className="h-full rounded-full bg-[#2B44CC] transition-all duration-300"
                style={{ width: `${Math.max(12, progressPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main 2-Column Application Workspace */}
        <div className="mx-auto mt-8 grid max-w-6xl items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Interactive Step Form Card */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-elevated">
              {/* Top Step Indicator Strip inside Card */}
              <div className="hidden border-b border-[#E1E5FA] bg-[#F6F7FF]/80 px-6 py-4 sm:block">
                <div className="grid grid-cols-6 gap-2">
                  {STEPS.map((s) => {
                    const Icon = s.icon;
                    const active = step === s.num;
                    const completed = step > s.num;
                    const clickable = completed && step < 6;
                    return (
                      <button
                        key={s.num}
                        type="button"
                        disabled={!clickable}
                        onClick={() => jumpToStep(s.num)}
                        className={`flex flex-col items-center rounded-xl px-2 py-2.5 text-center transition ${
                          active
                            ? 'bg-[#2B44CC] text-white shadow-sm'
                            : completed
                            ? 'bg-[#ECEFFF] text-[#2B44CC] hover:bg-[#dfe4fe]'
                            : 'text-[#6B7299]'
                        } ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                        ) : (
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        )}
                        <span className="mt-1 text-[11px] font-bold">{s.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 sm:p-9">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    {/* STEP 1: PERSONAL DETAILS */}
                    {step === 1 && (
                      <div className="space-y-6">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#F05A1F]">
                              Step 01 of 06
                            </p>
                            <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#182046]">
                              Personal Information
                            </h2>
                            <p className="mt-1 text-sm text-[#6B7299]">
                              Enter your legal name and contact information for admission records
                              and certificate issuance.
                            </p>
                          </div>
                          <Avatar src={form.avatarUrl} name={form.fullName || 'Applicant'} size="lg" />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                          <InputField
                            label="Full Name *"
                            placeholder="Chinedu Okafor"
                            error={fieldErrors.fullName}
                            value={form.fullName}
                            onChange={(e) => updateField('fullName', e.target.value)}
                          />
                          <InputField
                            label="Email Address *"
                            type="email"
                            placeholder="chinedu@example.com"
                            disabled={Boolean(user)}
                            hint={user ? 'Signed in with this account email' : undefined}
                            error={fieldErrors.email}
                            value={form.email}
                            onChange={(e) => updateField('email', e.target.value)}
                          />
                          <InputField
                            label="Phone Number (WhatsApp preferred) *"
                            placeholder="+234 800 000 0000"
                            error={fieldErrors.phone}
                            value={form.phone}
                            onChange={(e) => updateField('phone', e.target.value)}
                          />
                          <InputField
                            label="Profile Photo URL (Optional)"
                            placeholder="https://..."
                            value={form.avatarUrl}
                            onChange={(e) => updateField('avatarUrl', e.target.value)}
                          />
                        </div>

                        <TextareaField
                          label="Learning Goal / Motivation (Optional)"
                          rows={3}
                          placeholder="Briefly share what you hope to build or achieve through SOLVENN..."
                          value={form.motivation}
                          onChange={(e) => updateField('motivation', e.target.value)}
                        />

                        <div className="flex items-center justify-between border-t border-[#E1E5FA] pt-6">
                          <p className="text-xs text-[#6B7299]">
                            Already applied?{' '}
                            <Link to="/login" className="font-bold text-[#2B44CC] hover:text-[#F05A1F]">
                              Sign in here
                            </Link>
                          </p>
                          <Button variant="primary" size="lg" onClick={nextStep}>
                            Select Programme <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* STEP 2: PROGRAMME SELECTION */}
                    {step === 2 && (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#F05A1F]">
                            Step 02 of 06
                          </p>
                          <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#182046]">
                            Choose Your Programme Track
                          </h2>
                          <p className="mt-1 text-sm text-[#6B7299]">
                            Select the structured design or engineering programme you want to enrol in.
                          </p>
                        </div>

                        {loadingInit ? (
                          <div className="grid gap-4 sm:grid-cols-2">
                            {[1, 2, 3].map((n) => (
                              <div key={n} className="h-52 animate-pulse rounded-2xl bg-[#F6F7FF]" />
                            ))}
                          </div>
                        ) : apiError ? (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                            <p className="font-bold">Backend API Not Connected</p>
                            <p className="mt-1 text-xs leading-relaxed">{apiError}</p>
                            <Button
                              size="xs"
                              variant="secondary"
                              className="mt-3"
                              onClick={loadPublicCatalogue}
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
                            </Button>
                          </div>
                        ) : (
                          <div className="grid gap-4 sm:grid-cols-2">
                            {programmes.map((p) => {
                              const selected = form.programmeId === p._id;
                              const { icon: TrackIcon, badgeVariant } = getProgrammeVisual(p);
                              return (
                                <button
                                  type="button"
                                  key={p._id}
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      programmeId: p._id,
                                      cohortId: '',
                                    }))
                                  }
                                  className={`group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
                                    selected
                                      ? 'border-[#2B44CC] bg-[#ECEFFF]/55 shadow-md'
                                      : 'border-[#E1E5FA] bg-white hover:border-[#2B44CC]/40'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-start justify-between gap-2">
                                      <IconBadge
                                        icon={TrackIcon}
                                        variant={selected ? 'solidIndigo' : badgeVariant}
                                      />
                                      {selected ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2B44CC] px-2.5 py-1 text-[11px] font-bold text-white">
                                          <Check className="h-3 w-3" /> Selected
                                        </span>
                                      ) : (
                                        <Badge tone="slate">{p.durationLabel}</Badge>
                                      )}
                                    </div>
                                    <h3 className="mt-4 font-heading text-lg font-extrabold text-[#182046]">
                                      {p.title}
                                    </h3>
                                    <p className="mt-1.5 text-xs leading-relaxed text-[#6B7299]">
                                      {p.shortDescription}
                                    </p>
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                      {(p.technologies || []).slice(0, 4).map((t) => (
                                        <span
                                          key={t}
                                          className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#2B44CC] ring-1 ring-[#E1E5FA]"
                                        >
                                          {t}
                                        </span>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="mt-5 flex items-center justify-between border-t border-[#E1E5FA] pt-3.5">
                                    <span className="text-xs font-medium text-[#6B7299]">
                                      {p.modules?.length || 12} Modules
                                    </span>
                                    <span className="font-heading text-base font-extrabold text-[#182046]">
                                      {formatCurrency(p.fee, p.currency)}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex justify-between border-t border-[#E1E5FA] pt-6">
                          <Button variant="secondary" onClick={() => setStep(1)}>
                            <ArrowLeft className="h-4 w-4" /> Back
                          </Button>
                          <Button variant="primary" size="lg" onClick={nextStep}>
                            Select Cohort <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* STEP 3: COHORT SELECTION */}
                    {step === 3 && (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#F05A1F]">
                            Step 03 of 06
                          </p>
                          <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#182046]">
                            Select an Open Cohort
                          </h2>
                          <p className="mt-1 text-sm text-[#6B7299]">
                            Available intakes for{' '}
                            <strong className="text-[#182046]">{selectedProgramme?.title}</strong>.
                          </p>
                        </div>

                        {filteredCohorts.length === 0 ? (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                            No open cohorts are currently available for this track. Please select
                            another track or contact admissions.
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {filteredCohorts.map((c) => {
                              const selected = form.cohortId === c._id;
                              const fee =
                                c.feeOverride != null ? c.feeOverride : selectedProgramme?.fee || 0;
                              const fillPct = c.capacity
                                ? Math.min(100, Math.round(((c.enrolledCount || 0) / c.capacity) * 100))
                                : 0;

                              return (
                                <button
                                  type="button"
                                  key={c._id}
                                  disabled={c.availableSlots <= 0}
                                  onClick={() => updateField('cohortId', c._id)}
                                  className={`w-full rounded-2xl border-2 p-5 text-left transition ${
                                    selected
                                      ? 'border-[#2B44CC] bg-[#ECEFFF]/55 shadow-md'
                                      : 'border-[#E1E5FA] bg-white hover:border-[#2B44CC]/40'
                                  } disabled:cursor-not-allowed disabled:opacity-50`}
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h3 className="font-heading text-lg font-extrabold text-[#182046]">
                                          {c.name}
                                        </h3>
                                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#2B44CC] ring-1 ring-[#E1E5FA]">
                                          {c.code}
                                        </span>
                                      </div>
                                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7299]">
                                        <Clock className="h-3.5 w-3.5 text-[#F05A1F]" />
                                        {c.scheduleSummary}
                                      </p>
                                    </div>
                                    <Badge tone={c.availableSlots > 5 ? 'emerald' : 'orange'}>
                                      <Users className="h-3 w-3" /> {c.availableSlots} seats left
                                    </Badge>
                                  </div>

                                  <div className="mt-4 grid gap-3 border-t border-[#E1E5FA] pt-4 text-xs sm:grid-cols-4">
                                    <div>
                                      <span className="text-[#6B7299]">Starts</span>
                                      <p className="mt-0.5 font-bold text-[#182046]">
                                        {formatDate(c.startDate)}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[#6B7299]">Ends</span>
                                      <p className="mt-0.5 font-bold text-[#182046]">
                                        {formatDate(c.endDate)}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[#6B7299]">Reg. Deadline</span>
                                      <p className="mt-0.5 font-bold text-[#F05A1F]">
                                        {formatDate(c.registrationDeadline)}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[#6B7299]">Cohort Tuition</span>
                                      <p className="mt-0.5 font-heading text-sm font-extrabold text-[#2B44CC]">
                                        {formatCurrency(fee, selectedProgramme?.currency)}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="mt-3.5">
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E1E5FA]">
                                      <div
                                        className="h-full rounded-full bg-[#2B44CC]"
                                        style={{ width: `${Math.max(8, fillPct)}%` }}
                                      />
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex justify-between border-t border-[#E1E5FA] pt-6">
                          <Button variant="secondary" onClick={() => setStep(2)}>
                            <ArrowLeft className="h-4 w-4" /> Back
                          </Button>
                          <Button variant="primary" size="lg" onClick={nextStep}>
                            Account Setup <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* STEP 4: ACCOUNT CREATION */}
                    {step === 4 && (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#F05A1F]">
                            Step 04 of 06
                          </p>
                          <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#182046]">
                            Create Your Student Account
                          </h2>
                          <p className="mt-1 text-sm text-[#6B7299]">
                            {user
                              ? `You are signed in as ${user.email}. Review your details and submit your application.`
                              : 'Set a strong password to secure your SOLVENN student portal account.'}
                          </p>
                        </div>

                        {!user ? (
                          <div className="space-y-5">
                            <div className="grid gap-5 sm:grid-cols-2">
                              <div>
                                <label className="solven-label">Create Password *</label>
                                <div className="relative">
                                  <input
                                    type={showPw ? 'text' : 'password'}
                                    placeholder="Minimum 8 characters"
                                    value={form.password}
                                    onChange={(e) => updateField('password', e.target.value)}
                                    className="solven-input pr-11"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPw((v) => !v)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7299] hover:text-[#182046]"
                                    aria-label="Toggle password visibility"
                                  >
                                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                                {fieldErrors.password && (
                                  <p className="mt-1 text-xs font-medium text-red-600">
                                    {fieldErrors.password}
                                  </p>
                                )}
                              </div>

                              <div>
                                <label className="solven-label">Confirm Password *</label>
                                <div className="relative">
                                  <input
                                    type={showConfirmPw ? 'text' : 'password'}
                                    placeholder="Re-enter password"
                                    value={form.confirmPassword}
                                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                                    className="solven-input pr-11"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowConfirmPw((v) => !v)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7299] hover:text-[#182046]"
                                    aria-label="Toggle confirm password visibility"
                                  >
                                    {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                                {fieldErrors.confirmPassword && (
                                  <p className="mt-1 text-xs font-medium text-red-600">
                                    {fieldErrors.confirmPassword}
                                  </p>
                                )}
                              </div>
                            </div>

                            {form.password && (
                              <div className="rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-3.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-[#3B4266]">
                                    Password strength
                                  </span>
                                  <span className={`font-bold ${pwStrength.text}`}>
                                    {pwStrength.label}
                                  </span>
                                </div>
                                <div className="mt-2 grid grid-cols-4 gap-1.5">
                                  {[1, 2, 3, 4].map((bar) => (
                                    <div
                                      key={bar}
                                      className={`h-1.5 rounded-full transition ${
                                        pwStrength.score >= bar ? pwStrength.color : 'bg-[#DCE0FA]'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 rounded-2xl border border-[#2B44CC]/20 bg-[#ECEFFF]/50 p-4 text-sm text-[#182046]">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2B44CC]" />
                            <span>
                              Authenticated as <strong>{user.fullName}</strong> ({user.email})
                            </span>
                          </div>
                        )}

                        <p className="text-xs leading-relaxed text-[#6B7299]">
                          By creating your account, you agree to SOLVENN&apos;s{' '}
                          <Link to="/terms-and-conditions" className="font-semibold text-[#2B44CC] underline">
                            Terms & Conditions
                          </Link>{' '}
                          and{' '}
                          <Link to="/privacy-policy" className="font-semibold text-[#2B44CC] underline">
                            Privacy Policy
                          </Link>
                          .
                        </p>

                        <div className="flex justify-between border-t border-[#E1E5FA] pt-6">
                          <Button variant="secondary" onClick={() => setStep(3)}>
                            <ArrowLeft className="h-4 w-4" /> Back
                          </Button>
                          <Button
                            variant="primary"
                            size="lg"
                            loading={submitting}
                            onClick={handleCreateAccountAndApplication}
                          >
                            Submit & Proceed to Payment <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* STEP 5: TUITION PAYMENT */}
                    {step === 5 && (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#F05A1F]">
                            Step 05 of 06
                          </p>
                          <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#182046]">
                            Complete Tuition Payment
                          </h2>
                          <p className="mt-1 text-sm text-[#6B7299]">
                            {paymentInstructions ||
                              'Choose a payment structure and checkout securely via Paystack. Your payment is verified server-side before admissions approval.'}
                          </p>
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-3">
                          {[
                            {
                              id: 'full',
                              label: 'Full Tuition',
                              sub: 'One-time complete payment',
                              amount: effectiveFee,
                              enabled: true,
                            },
                            {
                              id: 'deposit',
                              label: 'Initial Deposit',
                              sub: 'Reserve your cohort seat',
                              amount: effectiveDeposit,
                              enabled: selectedProgramme?.paymentOptions?.allowDeposit !== false,
                            },
                            {
                              id: 'instalment',
                              label: `${instalmentCount}x Instalment`,
                              sub: 'First scheduled instalment',
                              amount: instalmentAmount,
                              enabled: Boolean(selectedProgramme?.paymentOptions?.allowInstalments),
                            },
                          ]
                            .filter((o) => o.enabled)
                            .map((plan) => {
                              const active = form.paymentPlan === plan.id;
                              return (
                                <button
                                  type="button"
                                  key={plan.id}
                                  onClick={() => updateField('paymentPlan', plan.id)}
                                  className={`rounded-2xl border-2 p-4 text-left transition ${
                                    active
                                      ? 'border-[#2B44CC] bg-[#ECEFFF]/60 shadow-sm'
                                      : 'border-[#E1E5FA] bg-white hover:border-[#2B44CC]/40'
                                  }`}
                                >
                                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#2B44CC]">
                                    {plan.label}
                                  </p>
                                  <p className="mt-1.5 font-heading text-lg font-extrabold text-[#182046]">
                                    {formatCurrency(plan.amount, selectedProgramme?.currency)}
                                  </p>
                                  <p className="mt-1 text-[11px] text-[#6B7299]">{plan.sub}</p>
                                </button>
                              );
                            })}
                        </div>

                        <div className="rounded-2xl border border-[#E1E5FA] bg-[#F6F7FF] p-5 space-y-2.5 text-sm">
                          <div className="flex justify-between">
                            <span className="text-[#6B7299]">Application Reference</span>
                            <span className="font-mono font-bold text-[#182046]">
                              {createdApplication?.referenceCode || '—'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6B7299]">Programme</span>
                            <span className="font-semibold text-[#182046]">
                              {selectedProgramme?.title}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6B7299]">Cohort Intake</span>
                            <span className="font-semibold text-[#182046]">
                              {selectedCohort?.name}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-t border-[#DCE0FA] pt-3 text-base">
                            <span className="font-bold text-[#182046]">Total Payable Now</span>
                            <span className="font-heading text-xl font-extrabold text-[#F05A1F]">
                              {formatCurrency(payableNow, selectedProgramme?.currency)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E5FA] pt-6">
                          <Button variant="secondary" onClick={() => setStep(6)}>
                            Pay Later from Portal
                          </Button>
                          <Button
                            variant="primary"
                            size="lg"
                            loading={submitting}
                            onClick={handlePayWithPaystack}
                            className="shadow-md shadow-[#F05A1F]/25"
                          >
                            <ShieldCheck className="h-4 w-4" /> Pay Securely with Paystack
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* STEP 6: CONFIRMATION */}
                    {step === 6 && (
                      <div className="py-4 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ECEFFF] text-[#2B44CC] ring-4 ring-[#ECEFFF]/60">
                          <CheckCircle2 className="h-8 w-8" strokeWidth={1.75} />
                        </div>

                        <h2 className="mt-5 font-heading text-2xl font-extrabold text-[#182046]">
                          {verifiedPayment ? 'Payment Verified & Received' : 'Application Saved'}
                        </h2>
                        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#6B7299]">
                          {verifiedPayment
                            ? 'Your Paystack payment has been verified server-side. Our admissions team will review your application and unlock your Student Portal once approved.'
                            : 'Your application reference has been created. Complete your tuition payment from your Admissions Status Portal to enter admissions review.'}
                        </p>

                        {createdApplication && (
                          <div className="mx-auto mt-6 max-w-md rounded-2xl border-2 border-dashed border-[#2B44CC]/35 bg-[#F6F7FF] p-5 text-left text-sm space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#6B7299]">
                                Application Reference
                              </span>
                              <button
                                type="button"
                                onClick={copyReference}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#2B44CC] ring-1 ring-[#E1E5FA] hover:bg-[#ECEFFF]"
                              >
                                {createdApplication.referenceCode}
                                {copiedRef ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#6B7299]">
                                Current Status
                              </span>
                              <Badge
                                tone={
                                  APPLICATION_STATUS_META[createdApplication.status]?.tone || 'amber'
                                }
                              >
                                {APPLICATION_STATUS_META[createdApplication.status]?.label ||
                                  createdApplication.status}
                              </Badge>
                            </div>
                            {verifiedPayment?.receiptNumber && (
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-[#6B7299]">
                                  Payment Receipt
                                </span>
                                <span className="font-mono text-xs font-bold text-[#F05A1F]">
                                  {verifiedPayment.receiptNumber}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="mt-8 flex flex-wrap justify-center gap-3">
                          <Button variant="primary" size="lg" onClick={() => navigate('/student')}>
                            Open Admissions Status Portal
                          </Button>
                          <Button variant="secondary" size="lg" onClick={() => navigate('/')}>
                            Return Home
                          </Button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT: Sticky Admissions Summary & Journey Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
            {/* Live Order & Selection Summary */}
            <div className="rounded-[24px] border border-white/80 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-extrabold text-[#182046]">
                  Application Summary
                </h3>
                <span className="rounded-full bg-[#ECEFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#2B44CC]">
                  Step {step}/6
                </span>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#E1E5FA] pt-4 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#6B7299]">Applicant</span>
                  <span className="truncate font-semibold text-[#182046]">
                    {form.fullName || 'Not entered yet'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6B7299]">Programme</span>
                  <span className="truncate font-semibold text-[#182046]">
                    {selectedProgramme?.title || 'Pending selection'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6B7299]">Cohort</span>
                  <span className="truncate font-semibold text-[#182046]">
                    {selectedCohort ? `${selectedCohort.name}` : 'Pending selection'}
                  </span>
                </div>
                {selectedCohort && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6B7299]">Start Date</span>
                    <span className="font-semibold text-[#182046]">
                      {formatDate(selectedCohort.startDate)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[#E1E5FA] pt-3">
                  <span className="font-bold text-[#182046]">Estimated Tuition</span>
                  <span className="font-heading text-base font-extrabold text-[#2B44CC]">
                    {selectedProgramme
                      ? formatCurrency(payableNow, selectedProgramme.currency)
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Admissions Guarantees Card */}
            <div className="rounded-[24px] bg-[#18246A] p-6 text-white shadow-elevated">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F05A1F]">
                Admissions Assurance
              </p>
              <h4 className="mt-1.5 font-heading text-base font-bold text-white">
                Transparent, Secure Enrolment
              </h4>
              <ul className="mt-4 space-y-3 text-xs text-[#C7CEFC]">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" strokeWidth={1.75} />
                  <span>Server-side Paystack verification with official receipt numbers.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" strokeWidth={1.75} />
                  <span>Every seat is reviewed and approved by our admissions board.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A1F]" strokeWidth={1.75} />
                  <span>Instant Student Portal unlock upon admission approval.</span>
                </li>
              </ul>
              <div className="mt-5 border-t border-white/10 pt-4 text-xs text-[#C7CEFC]">
                Need assistance?{' '}
                <Link to="/contact" className="font-bold text-white underline hover:text-[#F05A1F]">
                  Contact Admissions
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
