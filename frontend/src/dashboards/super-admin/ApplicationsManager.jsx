import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, MessageSquarePlus, Search, Clock } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useToast } from '../../context/ToastContext';
import { confirmAction, promptInput } from '../../utils/confirm';
import { APPLICATION_STATUS_META } from '../../constants';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';

export default function ApplicationsManager() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/applications', {
        params: { status: statusFilter || undefined, search, page },
      });
      setApplications(res.data.data || []);
      setTotalPages(res.data.meta?.totalPages || 1);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (app) => {
    const unpaid = app.paymentStatus === 'unpaid';
    const ok = await confirmAction({
      title: `Approve admission for ${app.fullName}?`,
      text: unpaid
        ? 'WARNING: Payment has NOT been confirmed yet. Approving will override payment verification and immediately unlock the Student Dashboard.'
        : `This will enrol ${app.fullName} into ${app.cohort?.name}, unlock their Student Portal, and dispatch an admission email.`,
      confirmButtonText: unpaid ? 'Approve Anyway (Override)' : 'Approve Admission',
      variant: unpaid ? 'danger' : 'primary',
    });
    if (!ok) return;
    try {
      await api.post(`/applications/${app._id}/approve`, { allowUnpaidOverride: unpaid });
      toast.success(`Admission approved for ${app.fullName}!`);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleReject = async (app) => {
    const reason = await promptInput({
      title: `Reject application ${app.referenceCode}`,
      inputLabel: 'Reason / Note for applicant (included in notification email)',
      inputPlaceholder: 'e.g., Cohort capacity filled / incomplete details...',
      confirmButtonText: 'Reject Application',
    });
    if (reason === null) return;
    try {
      await api.post(`/applications/${app._id}/reject`, { reason });
      toast.info('Application rejected and applicant notified.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleMarkUnderReview = async (app) => {
    try {
      await api.patch(`/applications/${app._id}/under-review`);
      toast.info(`Marked ${app.referenceCode} as Under Review.`);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleAddNote = async (app) => {
    const note = await promptInput({
      title: `Add Internal Note (${app.referenceCode})`,
      inputLabel: 'Internal admissions note (visible to administrators only)',
      confirmButtonText: 'Save Note',
    });
    if (!note || !note.trim()) return;
    try {
      await api.post(`/applications/${app._id}/notes`, { note });
      toast.success('Internal note added.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">
            Student Applications
          </h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Verify Paystack payments and approve or reject cohort admissions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search ref, name, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="solven-input w-56 pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="solven-input w-48"
          >
            <option value="">All Statuses</option>
            <option value="pending_payment">Pending Payment</option>
            <option value="payment_confirmed">Payment Confirmed</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <DataTable
        loading={loading}
        data={applications}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No applications found"
        columns={[
          {
            key: 'applicant',
            header: 'Applicant',
            render: (a) => (
              <div>
                <p className="font-mono text-[11px] font-bold text-[#2B44CC]">{a.referenceCode}</p>
                <p className="font-semibold text-[#18246A]">{a.fullName}</p>
                <p className="text-xs text-[#6B7299]">{a.email} • {a.phone}</p>
              </div>
            ),
          },
          {
            key: 'programme',
            header: 'Programme & Cohort',
            render: (a) => (
              <div className="text-xs">
                <p className="font-semibold text-[#18246A]">{a.programme?.title}</p>
                <p className="text-[#6B7299]">{a.cohort?.name} ({a.cohort?.code})</p>
              </div>
            ),
          },
          {
            key: 'payment',
            header: 'Payment',
            render: (a) => (
              <div className="text-xs">
                <p className="font-bold text-[#18246A]">
                  {formatCurrency(a.amountPaid, a.currency)} / {formatCurrency(a.expectedFee, a.currency)}
                </p>
                <Badge tone={a.paymentStatus === 'paid' ? 'emerald' : a.paymentStatus === 'partial' ? 'blue' : 'amber'}>
                  {a.paymentStatus.toUpperCase()}
                </Badge>
              </div>
            ),
          },
          {
            key: 'status',
            header: 'Admission Status',
            render: (a) => {
              const m = APPLICATION_STATUS_META[a.status] || { label: a.status, tone: 'slate' };
              return <Badge tone={m.tone}>{m.label}</Badge>;
            },
          },
          { key: 'date', header: 'Applied', render: (a) => formatDate(a.createdAt) },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (a) => (
              <div className="inline-flex items-center gap-1.5">
                {a.status === 'payment_confirmed' && (
                  <Button size="xs" variant="mint" onClick={() => handleMarkUnderReview(a)} title="Mark Under Review">
                    <Clock className="h-3.5 w-3.5" /> Review
                  </Button>
                )}
                {a.status !== 'approved' && (
                  <>
                    <Button size="xs" variant="primary" onClick={() => handleApprove(a)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                    {a.status !== 'rejected' && (
                      <Button size="xs" variant="secondary" onClick={() => handleReject(a)} title="Reject application">
                        <XCircle className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    )}
                  </>
                )}
                <Button size="xs" variant="ghost" onClick={() => handleAddNote(a)} title="Add internal note">
                  <MessageSquarePlus className="h-3.5 w-3.5 text-[#6B7299]" />
                </Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
