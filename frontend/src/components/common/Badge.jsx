const TONES = {
  emerald: 'bg-[#ECEFFF] text-[#2B44CC] border-[#2B44CC]/20',
  orange: 'bg-[#FFF1EB] text-[#F05A1F] border-[#F05A1F]/20',
  navy: 'bg-[#18246A] text-white border-[#18246A]',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  slate: 'bg-[#F6F7FF] text-[#6B7299] border-[#E1E5FA]',
};

export default function Badge({ children, tone = 'slate', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${
        TONES[tone] || TONES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}
