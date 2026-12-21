import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, CalendarDays, TrendingUp, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../../components/common/Button';
import IconBadge from '../../components/common/IconBadge';
import { GoogleIcon } from '../../components/common/BrandIcons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLE_DASHBOARD_HOME } from '../../constants';
import { extractApiError } from '../../utils/formatters';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function LoginPage() {
  const { loginWithEmail, loginWithGoogle, isFirebaseClientConfigured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const redirectUser = (profileData) => {
    const role = profileData?.user?.role || 'student';
    if (
      role === 'student' &&
      !profileData?.hasApprovedEnrollment &&
      (!profileData?.applications || profileData.applications.length === 0)
    ) {
      toast.info('Account ready! Complete your programme & cohort application to apply.');
      navigate('/register', { replace: true });
      return;
    }
    const dest = location.state?.from || ROLE_DASHBOARD_HOME[role] || '/student';
    navigate(dest, { replace: true });
  };

  const onSubmit = async ({ email, password }) => {
    try {
      const data = await loginWithEmail(email, password);
      toast.success(`Welcome back, ${data.user.fullName}`);
      redirectUser(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Invalid email or password.'));
    }
  };

  const handleGoogle = async () => {
    try {
      setGoogleLoading(true);
      const data = await loginWithGoogle();
      toast.success(`Signed in as ${data.user.fullName}`);
      redirectUser(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Google Sign-In failed.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleReset = () => {
    toast.info('Need a password reset? Contact admissions@solvenn.academy or your cohort administrator.');
  };

  return (
    <section className="solven-hero-bg relative overflow-hidden">
      <div className="solven-container relative flex min-h-[calc(100vh-5rem)] items-center py-10 lg:py-14">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12">
          {/* LEFT: Frosted Periwinkle Glass Login Card (Matching Template) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto w-full max-w-md lg:col-span-5 lg:mx-0"
          >
            <div className="solven-glass-card p-8 sm:p-10">
              <p className="font-heading text-sm font-extrabold tracking-wide text-[#F05A1F]">
                SOLVENN
              </p>
              <h1 className="mt-1.5 font-heading text-3xl font-extrabold text-[#182046]">
                Login
              </h1>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182046]">Email</label>
                  <input
                    type="email"
                    placeholder="username@gmail.com"
                    className="w-full rounded-xl border border-white/80 bg-white px-4 py-3 text-sm text-[#182046] placeholder:text-[#9AA0C2] shadow-sm transition focus:border-[#2B44CC] focus:outline-none focus:ring-2 focus:ring-[#2B44CC]/15"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182046]">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Password"
                      className="w-full rounded-xl border border-white/80 bg-white px-4 py-3 pr-11 text-sm text-[#182046] placeholder:text-[#9AA0C2] shadow-sm transition focus:border-[#2B44CC] focus:outline-none focus:ring-2 focus:ring-[#2B44CC]/15"
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9AA0C2] transition hover:text-[#182046]"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.password.message}</p>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs font-semibold text-[#182046]/80 transition hover:text-[#F05A1F]"
                  >
                    Forgot Password?
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  className="mt-2 w-full !rounded-xl !py-3.5 text-sm font-bold shadow-md shadow-[#F05A1F]/25"
                >
                  Sign In
                </Button>
              </form>

              <p className="my-5 text-center text-xs font-medium text-[#3B4266]">
                or continue with
              </p>

              {/* Google Sign-In Pill Button */}
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogle}
                  className="flex items-center justify-center gap-2.5 rounded-full border border-white/80 bg-white px-5 py-3 text-xs font-bold text-[#182046] shadow-sm transition hover:bg-[#F6F7FF] hover:shadow-md disabled:opacity-60"
                >
                  <GoogleIcon className="h-[18px] w-[18px]" />
                  {googleLoading ? 'Connecting Google...' : 'Continue with Google'}
                </button>
              </div>

              <p className="mt-6 text-center text-xs text-[#3B4266]">
                Don&apos;t have an account yet?{' '}
                <Link to="/register" className="font-bold text-[#182046] hover:text-[#F05A1F] hover:underline">
                  Register for free
                </Link>
              </p>
            </div>
          </motion.div>

          {/* RIGHT: Unique Nigerian Female Student Portrait + Refined Floating Badges */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative hidden self-end lg:col-span-7 lg:flex lg:items-end lg:justify-end"
          >
            <div className="relative w-full">
              <div className="h-[610px] w-full overflow-hidden">
                <img
                  src="/images/login-student.jpg"
                  alt="Nigerian female software engineering student at SOLVENN"
                  className="h-full w-full object-cover object-[76%_12%]"
                />
              </div>

              {/* Signature Floating Dashed White Stat Card */}
              <div className="absolute bottom-14 left-4 z-20 flex items-center gap-4 rounded-2xl border-2 border-dashed border-[#2B44CC]/55 bg-white px-5 py-4 shadow-elevated">
                <IconBadge icon={CalendarDays} variant="solidIndigo" size="lg" />
                <div>
                  <p className="font-heading text-xl font-extrabold leading-none text-[#182046]">
                    Live Cohorts
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#6B7299]">
                    Instructor-Led Training
                  </p>
                </div>
              </div>

              {/* Signature Floating Coral Orange Analytics Badge */}
              <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2">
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
  );
}
