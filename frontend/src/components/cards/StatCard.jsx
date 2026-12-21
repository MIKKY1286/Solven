export default function StatCard({ label, value, subtext, icon: Icon, accent = 'emerald' }) {
  const iconStyle =
    accent === 'navy'
      ? 'bg-[#ECEFFF] text-[#2B44CC] ring-1 ring-[#2B44CC]/15'
      : accent === 'amber'
      ? 'bg-[#FFF1EB] text-[#F05A1F] ring-1 ring-[#F05A1F]/15'
      : accent === 'blue'
      ? 'bg-[#ECEFFF] text-[#2B44CC] ring-1 ring-[#2B44CC]/15'
      : 'bg-[#FFF1EB] text-[#F05A1F] ring-1 ring-[#F05A1F]/15';

  return (
    <div className="solven-card p-5 transition hover:border-[#2B44CC]/30">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7299]">{label}</p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#182046]">{value}</p>
          {subtext && <p className="mt-1 text-xs text-[#6B7299]">{subtext}</p>}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </div>
        )}
      </div>
    </div>
  );
}
