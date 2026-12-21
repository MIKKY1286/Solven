import { Loader2 } from 'lucide-react';

const VARIANTS = {
  // Primary CTA — Vibrant Coral Orange (matches template "Sign In" CTA)
  primary:
    'bg-[#F05A1F] text-white hover:bg-[#DA4B13] border border-transparent shadow-sm focus:ring-[#F05A1F]/30',
  // Royal Indigo CTA (matches template "ENROLL NOW" button)
  navy:
    'bg-[#2B44CC] text-white hover:bg-[#2238B0] border border-transparent shadow-sm focus:ring-[#2B44CC]/30',
  secondary:
    'bg-white text-[#182046] border border-[#DCE0FA] hover:bg-[#F6F7FF] hover:border-[#2B44CC]/40 focus:ring-[#2B44CC]/15',
  mint:
    'bg-[#ECEFFF] text-[#2B44CC] border border-[#2B44CC]/15 hover:bg-[#DFE4FE] focus:ring-[#2B44CC]/20',
  danger:
    'bg-red-600 text-white hover:bg-red-700 border border-transparent focus:ring-red-500/30',
  ghost:
    'bg-transparent text-[#3B4266] hover:bg-[#ECEFFF] border border-transparent focus:ring-[#2B44CC]/15',
};

const SIZES = {
  xs: 'px-3 py-1.5 text-xs',
  sm: 'px-4 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-sm',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
