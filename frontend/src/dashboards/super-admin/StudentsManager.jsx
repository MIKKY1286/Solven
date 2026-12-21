import { useEffect, useState, useCallback } from 'react';
import { Search, Eye, Ban, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { Avatar } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { confirmAction } from '../../utils/confirm';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';

export default function StudentsManager() {
  const [students, setStudents] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [search, setSearch] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [cohortId, setCohortId] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const toast = useToast();

  useEffect(() => {
    Promise.all([api.get('/programmes'), api.get('/cohorts')])
      .then(([pRes, cRes]) => {
        setProgrammes(pRes.data.data || []);
        setCohorts(cRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/students', {
        params: {
          search,
          programmeId: programmeId || undefined,
          cohortId: cohortId || undefined,
          page,
        },
      });
      setStudents(res.data.data || []);
      setTotalPages(res.data.meta?.totalPages || 1);
    } finally {
      setLoading(false);
    }
  }, [search, programmeId, cohortId, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id) => {
    const res = await api.get(`/users/students/${id}`);
    setDetail(res.data.data);
  };

  const toggleStatus = async (student) => {
    const nextStatus = student.status === 'active' ? 'suspended' : 'active';
    const ok = await confirmAction({
      title: `${nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} student account?`,
      text: `${student.fullName} (${student.email}) will be marked ${nextStatus}.`,
      confirmButtonText: nextStatus === 'suspended' ? 'Suspend Account' : 'Reactivate',
      variant: nextStatus === 'suspended' ? 'danger' : 'primary',
    });
    if (!ok) return;
    try {
      await api.patch(`/users/${student._id}/status`, { status: nextStatus });
      toast.success(`Student account ${nextStatus}.`);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Students</h1>
          <p className="mt-1 text-sm text-[#6B7299]">Search, filter, inspect payment & attendance history, and manage access.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="solven-input w-56 pl-9"
            />
          </div>
          <select
            value={programmeId}
            onChange={(e) => {
              setProgrammeId(e.target.value);
              setPage(1);
            }}
            className="solven-input w-44"
          >
            <option value="">All Programmes</option>
            {programmes.map((p) => (
              <option key={p._id} value={p._id}>{p.title}</option>
            ))}
          </select>
          <select
            value={cohortId}
            onChange={(e) => {
              setCohortId(e.target.value);
              setPage(1);
            }}
            className="solven-input w-44"
          >
            <option value="">All Cohorts</option>
            {cohorts.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        loading={loading}
        data={students}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No students found"
        columns={[
          {
            key: 'student',
            header: 'Student',
            render: (s) => (
              <div className="flex items-center gap-3">
                <Avatar src={s.avatarUrl} name={s.fullName} size="sm" />
                <div>
                  <p className="font-semibold text-[#18246A]">{s.fullName}</p>
                  <p className="text-xs text-[#6B7299]">{s.email}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'enrollments',
            header: 'Enrolled Track',
            render: (s) =>
              s.enrollments?.length ? (
                <div className="space-y-1">
                  {s.enrollments.map((e) => (
                    <p key={e._id} className="text-xs font-medium text-[#18246A]">
                      {e.programme?.title} <span className="text-[#6B7299]">({e.cohort?.code})</span>
                    </p>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-[#6B7299]">Pending admission</span>
              ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (s) => (
              <Badge tone={s.status === 'active' ? 'emerald' : 'red'}>{s.status.toUpperCase()}</Badge>
            ),
          },
          { key: 'joined', header: 'Registered', render: (s) => formatDate(s.createdAt) },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (s) => (
              <div className="inline-flex items-center gap-1.5">
                <Button size="xs" variant="secondary" onClick={() => openDetail(s._id)}>
                  <Eye className="h-3.5 w-3.5" /> View
                </Button>
                <Button size="xs" variant="ghost" onClick={() => toggleStatus(s)}>
                  {s.status === 'active' ? (
                    <Ban className="h-3.5 w-3.5 text-red-600" />
                  ) : (
                    <CheckCircle className="h-3.5 w-3.5 text-[#2B44CC]" />
                  )}
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.student?.fullName || 'Student Profile'}
        subtitle={detail?.student?.email}
        size="xl"
      >
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E1E5FA] p-3.5">
                <p className="text-xs text-[#6B7299]">Phone</p>
                <p className="mt-1 font-semibold text-[#18246A]">{detail.student.phone || '—'}</p>
              </div>
              <div className="rounded-lg border border-[#E1E5FA] p-3.5">
                <p className="text-xs text-[#6B7299]">Attendance Rate</p>
                <p className="mt-1 font-bold text-[#2B44CC]">{detail.attendance?.rate || 0}% ({detail.attendance?.totalSessions || 0} sessions)</p>
              </div>
              <div className="rounded-lg border border-[#E1E5FA] p-3.5">
                <p className="text-xs text-[#6B7299]">Payments Made</p>
                <p className="mt-1 font-bold text-[#18246A]">{detail.payments?.length || 0} transactions</p>
              </div>
            </div>

            <div>
              <h4 className="font-heading text-sm font-bold text-[#18246A]">Payment History</h4>
              {detail.payments?.length ? (
                <div className="mt-2 divide-y divide-[#E1E5FA] rounded-lg border border-[#E1E5FA]">
                  {detail.payments.map((p) => (
                    <div key={p._id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                      <div>
                        <p className="font-mono font-bold text-[#18246A]">{p.reference}</p>
                        <p className="text-[#6B7299]">{p.programme?.title} • {formatDate(p.paidAt || p.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#2B44CC]">{formatCurrency(p.amount, p.currency)}</p>
                        <Badge tone={p.status === 'success' ? 'emerald' : 'amber'}>{p.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-[#6B7299]">No payment transactions yet.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
