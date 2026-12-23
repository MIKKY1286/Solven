import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function StatCard({ label, value, subtext, icon: Icon, accent = 'emerald', to, onClick }) {
  const iconStyle =
    accent === 'navy'
      ? 'bg-[#ECEFFF] text-[#2B44CC] ring-1 ring-[#2B44CC]/15'
      : accent === 'amber'
      ? 'bg-[#FFF1EB] text-[#F05A1F] ring-1 ring-[#F05A1F]/15'
      : accent === 'blue'
      ? 'bg-[#ECEFFF] text-[#2B44CC] ring-1 ring-[#2B44CC]/15'
      : 'bg-[#FFF1EB] text-[#F05A1F] ring-1 ring-[#F05A1F]/15';

  const interactive = Boolean(to || onClick);

  const cardClass = `solven-card group block w-full p-5 text-left transition-all duration-150 ${
    interactive
      ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#2B44CC]/40 hover:shadow-md hover:shadow-[#2B44CC]/10 focus:outline-none focus:ring-2 focus:ring-[#2B44CC]/25'
      : 'hover:border-[#2B44CC]/30'
  }`;

  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7299] transition-colors group-hover:text-[#2B44CC]">
            {label}
          </p>
          {interactive && (
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9AA0C2] opacity-60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F05A1F] group-hover:opacity-100" />
          )}
        </div>
        <p className="mt-2 font-heading text-2xl font-extrabold text-[#182046]">{value}</p>
        {subtext && <p className="mt-1 text-xs text-[#6B7299]">{subtext}</p>}
      </div>
      {Icon && (
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ${
            interactive ? 'group-hover:scale-105' : ''
          } ${iconStyle}`}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className={cardClass}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClass}>
        {content}
      </button>
    );
  }

  return <div className={cardClass}>{content}</div>;
}
