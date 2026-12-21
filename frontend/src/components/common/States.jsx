import { Loader2, AlertTriangle, Inbox } from 'lucide-react';
import Button from './Button';
import { getInitials } from '../../utils/formatters';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-[#2B44CC]" />
      <p className="text-sm font-medium text-[#6B7299]">{label}</p>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <LoadingSpinner label="Loading SOLVENN workspace..." />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F6F7FF] text-[#6B7299] ring-1 ring-[#E1E5FA]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-heading text-base font-bold text-[#18246A]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-[#6B7299]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="font-heading text-base font-bold text-[#18246A]">{title}</h3>
      {message && <p className="mt-1.5 max-w-md text-sm text-red-700">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          Try Again
        </Button>
      )}
    </div>
  );
}

export function Avatar({ src, name, size = 'md' }) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
      ? 'h-14 w-14 text-base'
      : size === 'xl'
      ? 'h-20 w-20 text-xl'
      : 'h-10 w-10 text-xs';

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Profile'}
        className={`${dims} shrink-0 rounded-full border border-[#E1E5FA] object-cover`}
      />
    );
  }

  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center rounded-full bg-[#18246A] font-heading font-bold text-white`}
    >
      {getInitials(name)}
    </div>
  );
}
