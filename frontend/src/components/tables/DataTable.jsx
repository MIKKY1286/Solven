import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LoadingSpinner, EmptyState } from '../common/States';
import Button from '../common/Button';

export default function DataTable({
  columns,
  data = [],
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your current view.',
  page,
  totalPages,
  onPageChange,
  keyField = '_id',
}) {
  if (loading) {
    return (
      <div className="solven-card">
        <LoadingSpinner />
      </div>
    );
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="solven-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#E1E5FA] text-left text-sm">
          <thead className="bg-[#F6F7FF]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`whitespace-nowrap px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#6B7299] ${
                    col.align === 'right' ? 'text-right' : ''
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E5FA] bg-white">
            {data.map((row, idx) => (
              <tr key={row[keyField] || idx} className="transition hover:bg-[#F6F7FF]/80">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-5 py-4 align-middle text-[#3B4266] ${
                      col.align === 'right' ? 'text-right' : ''
                    } ${col.className || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between border-t border-[#E1E5FA] bg-[#F6F7FF] px-5 py-3">
          <p className="text-xs font-medium text-[#6B7299]">
            Page <span className="font-semibold text-[#18246A]">{page}</span> of{' '}
            <span className="font-semibold text-[#18246A]">{totalPages}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>
            <Button
              size="xs"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
