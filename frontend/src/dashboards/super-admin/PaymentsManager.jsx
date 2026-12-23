import { useEffect, useState, useCallback } from 'react';
import { CreditCard, Download, Receipt, CheckCircle2, Clock, XCircle } from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/cards/StatCard';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { PAYMENT_STATUS_META } from '../../constants';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function PaymentsManager() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/payments', {
        params: { status: statusFilter || undefined, page },
      });
      setPayments(res.data.data || []);
      setSummary(res.data.meta?.summary || {});
      setTotalPages(res.data.meta?.totalPages || 1);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExportCsv = async () => {
    const res = await api.get('/payments/export/csv', {
      params: { status: statusFilter || undefined },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'solvenn-payments.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Payments & Revenue</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Server-verified Paystack transactions, payment receipts, and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="solven-input w-44"
          >
            <option value="">All Transactions</option>
            <option value="success">Successful</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Confirmed Revenue"
          value={formatCurrency(summary.totalRevenue || 0)}
          icon={CreditCard}
          onClick={() => { setStatusFilter('success'); setPage(1); }}
        />
        <StatCard
          label="Successful"
          value={summary.successfulCount || 0}
          icon={CheckCircle2}
          accent="emerald"
          onClick={() => { setStatusFilter('success'); setPage(1); }}
        />
        <StatCard
          label="Pending Amount"
          value={formatCurrency(summary.pendingAmount || 0)}
          subtext={`${summary.pendingCount || 0} pending`}
          icon={Clock}
          accent="amber"
          onClick={() => { setStatusFilter('pending'); setPage(1); }}
        />
        <StatCard
          label="Failed"
          value={summary.failedCount || 0}
          icon={XCircle}
          accent="navy"
          onClick={() => { setStatusFilter('failed'); setPage(1); }}
        />
      </div>

      <DataTable
        loading={loading}
        data={payments}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No payment transactions found"
        columns={[
          {
            key: 'ref',
            header: 'Reference',
            render: (p) => (
              <div>
                <p className="font-mono text-xs font-bold text-[#18246A]">{p.reference}</p>
                {p.receiptNumber && <p className="font-mono text-[11px] text-[#2B44CC]">{p.receiptNumber}</p>}
              </div>
            ),
          },
          {
            key: 'student',
            header: 'Student',
            render: (p) => (
              <div>
                <p className="font-semibold text-[#18246A]">{p.user?.fullName}</p>
                <p className="text-xs text-[#6B7299]">{p.user?.email}</p>
              </div>
            ),
          },
          {
            key: 'programme',
            header: 'Programme / Plan',
            render: (p) => (
              <div className="text-xs">
                <p className="font-medium text-[#18246A]">{p.programme?.title}</p>
                <p className="uppercase text-[#6B7299]">{p.paymentType}</p>
              </div>
            ),
          },
          {
            key: 'amount',
            header: 'Amount',
            render: (p) => <span className="font-bold text-[#18246A]">{formatCurrency(p.amount, p.currency)}</span>,
          },
          {
            key: 'status',
            header: 'Status',
            render: (p) => {
              const m = PAYMENT_STATUS_META[p.status] || { label: p.status, tone: 'slate' };
              return <Badge tone={m.tone}>{m.label}</Badge>;
            },
          },
          { key: 'date', header: 'Date', render: (p) => formatDateTime(p.paidAt || p.createdAt) },
          {
            key: 'actions',
            header: 'Receipt',
            align: 'right',
            render: (p) => (
              <Button size="xs" variant="secondary" onClick={() => setReceipt(p)}>
                <Receipt className="h-3.5 w-3.5" /> View
              </Button>
            ),
          },
        ]}
      />

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Official Payment Receipt" size="sm">
        {receipt && (
          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-[#18246A] p-4 text-white">
              <p className="text-[11px] uppercase tracking-wider text-[#F05A1F]">SOLVENN Tuition Receipt</p>
              <p className="mt-1 font-heading text-2xl font-extrabold">
                {formatCurrency(receipt.amount, receipt.currency)}
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-300">
                {receipt.receiptNumber || receipt.reference}
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-[#6B7299]">Student</span><span className="font-semibold text-[#18246A]">{receipt.user?.fullName}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7299]">Programme</span><span className="font-semibold text-[#18246A]">{receipt.programme?.title}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7299]">Cohort</span><span className="font-semibold text-[#18246A]">{receipt.cohort?.name}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7299]">Reference</span><span className="font-mono font-semibold">{receipt.reference}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7299]">Payment Type</span><span className="uppercase font-semibold">{receipt.paymentType}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7299]">Status</span><span className="uppercase font-bold text-[#2B44CC]">{receipt.status}</span></div>
              <div className="flex justify-between"><span className="text-[#6B7299]">Date</span><span>{formatDateTime(receipt.paidAt || receipt.createdAt)}</span></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
