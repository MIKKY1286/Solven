import { useEffect, useState } from 'react';
import { Award, Download, Ban } from 'lucide-react';
import api, { API_BASE_URL } from '../../services/api';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useToast } from '../../context/ToastContext';
import { confirmAction } from '../../utils/confirm';
import { formatDate, extractApiError } from '../../utils/formatters';

export default function CertificatesManager() {
  const [tab, setTab] = useState('eligible');
  const [eligible, setEligible] = useState([]);
  const [issued, setIssued] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [eRes, cRes] = await Promise.all([
        api.get('/certificates/eligible'),
        api.get('/certificates'),
      ]);
      setEligible(eRes.data.data || []);
      setIssued(cRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleIssue = async (row) => {
    const ok = await confirmAction({
      title: `Issue SOLVENN Certificate to ${row.student.fullName}?`,
      text: row.eligible
        ? `Meets all academy criteria (${row.metrics.progressPercentage}% progress, ${row.metrics.attendanceRate}% attendance).`
        : `Note: Student currently has unmet thresholds (${row.reasons.join(' ')}). Issue with administrative override?`,
      confirmButtonText: row.eligible ? 'Issue Certificate' : 'Issue with Override',
      variant: row.eligible ? 'primary' : 'danger',
    });
    if (!ok) return;
    try {
      await api.post('/certificates/issue', {
        enrollmentId: row.enrollmentId,
        overrideEligibility: !row.eligible,
      });
      toast.success('Official certificate issued and emailed to graduate.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleRevoke = async (cert) => {
    const ok = await confirmAction({
      title: `Revoke certificate ${cert.certificateId}?`,
      text: 'Public verification will immediately mark this certificate as revoked.',
      confirmButtonText: 'Revoke',
      variant: 'danger',
    });
    if (!ok) return;
    await api.patch(`/certificates/${cert._id}/revoke`, { reason: 'Revoked by administration' });
    toast.info('Certificate revoked.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Certificates</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Evaluate graduation eligibility, issue verifiable PDF credentials, and manage issued certificates.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E1E5FA] bg-white p-1">
          <button
            onClick={() => setTab('eligible')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
              tab === 'eligible' ? 'bg-[#18246A] text-white' : 'text-[#6B7299]'
            }`}
          >
            Graduation Candidates ({eligible.length})
          </button>
          <button
            onClick={() => setTab('issued')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
              tab === 'issued' ? 'bg-[#18246A] text-white' : 'text-[#6B7299]'
            }`}
          >
            Issued Certificates ({issued.length})
          </button>
        </div>
      </div>

      {tab === 'eligible' ? (
        <DataTable
          loading={loading}
          data={eligible}
          keyField="enrollmentId"
          emptyTitle="No enrolled students to evaluate yet"
          columns={[
            {
              key: 'student',
              header: 'Student',
              render: (r) => (
                <div>
                  <p className="font-semibold text-[#18246A]">{r.student.fullName}</p>
                  <p className="text-xs text-[#6B7299]">{r.programme.title} • {r.cohort.code}</p>
                </div>
              ),
            },
            {
              key: 'metrics',
              header: 'Academic Standing',
              render: (r) => (
                <div className="text-xs text-[#3B4266]">
                  Progress: <strong>{r.metrics.progressPercentage}%</strong> • Attendance:{' '}
                  <strong>{r.metrics.attendanceRate}%</strong> • Avg Grade:{' '}
                  <strong>{r.metrics.averageGrade}%</strong>
                </div>
              ),
            },
            {
              key: 'eligible',
              header: 'Eligibility',
              render: (r) => (
                <Badge tone={r.eligible ? 'emerald' : 'amber'}>
                  {r.eligible ? 'Eligible' : 'Threshold Unmet'}
                </Badge>
              ),
            },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) =>
                r.certificate ? (
                  <Badge tone="navy">{r.certificate.certificateId}</Badge>
                ) : (
                  <Button size="xs" onClick={() => handleIssue(r)}>
                    <Award className="h-3.5 w-3.5" /> Issue Certificate
                  </Button>
                ),
            },
          ]}
        />
      ) : (
        <DataTable
          loading={loading}
          data={issued}
          emptyTitle="No certificates issued yet"
          columns={[
            {
              key: 'id',
              header: 'Certificate ID',
              render: (c) => <span className="font-mono text-xs font-bold text-[#2B44CC]">{c.certificateId}</span>,
            },
            { key: 'student', header: 'Graduate', render: (c) => c.studentName },
            { key: 'prog', header: 'Programme', render: (c) => c.programmeName },
            { key: 'date', header: 'Issued', render: (c) => formatDate(c.completionDate) },
            {
              key: 'status',
              header: 'Status',
              render: (c) => <Badge tone={c.status === 'active' ? 'emerald' : 'red'}>{c.status.toUpperCase()}</Badge>,
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (c) => (
                <div className="inline-flex items-center gap-1.5">
                  {c.status === 'active' && (
                    <>
                      <a
                        href={`${API_BASE_URL}/certificates/download/${encodeURIComponent(c.certificateId)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button size="xs" variant="secondary">
                          <Download className="h-3.5 w-3.5" /> PDF
                        </Button>
                      </a>
                      <Button size="xs" variant="ghost" onClick={() => handleRevoke(c)}>
                        <Ban className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
