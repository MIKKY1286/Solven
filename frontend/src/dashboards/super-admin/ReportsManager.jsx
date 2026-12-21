import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import api from '../../services/api';
import Button from '../../components/common/Button';
import DataTable from '../../components/tables/DataTable';
import { LoadingSpinner, ErrorState } from '../../components/common/States';
import { formatCurrency, extractApiError } from '../../utils/formatters';

export default function ReportsManager() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/detailed');
      setData(res.data.data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = async (type) => {
    const res = await api.get(`/reports/export/${type}`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `solven-${type}-report.csv`;
    a.click();
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Real-time enrolment, revenue, cohort capacity, attendance, and assignment performance reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => exportCsv('enrollments')}>
            <Download className="h-4 w-4" /> Enrolments CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={() => exportCsv('attendance')}>
            <Download className="h-4 w-4" /> Attendance CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="solven-card p-6">
          <h2 className="font-heading text-base font-bold text-[#18246A]">Revenue by Programme</h2>
          <div className="mt-4 h-64">
            {data?.revenueByProgramme?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.revenueByProgramme}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5FA" />
                  <XAxis dataKey="programme" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Bar dataKey="totalRevenue" fill="#2B44CC" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-xs text-[#6B7299]">No revenue data yet.</p>
            )}
          </div>
        </div>

        <div className="solven-card p-6">
          <h2 className="font-heading text-base font-bold text-[#18246A]">Attendance Rate by Cohort (%)</h2>
          <div className="mt-4 h-64">
            {data?.attendanceByCohort?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.attendanceByCohort}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5FA" />
                  <XAxis dataKey="cohort" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="rate" fill="#18246A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-xs text-[#6B7299]">No attendance data yet.</p>
            )}
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-3 font-heading text-base font-bold text-[#18246A]">Cohort Capacity & Fill Report</h2>
        <DataTable
          data={data?.cohortPerformance || []}
          keyField="code"
          columns={[
            { key: 'name', header: 'Cohort' },
            { key: 'code', header: 'Code' },
            { key: 'programme', header: 'Programme' },
            { key: 'status', header: 'Status' },
            { key: 'enrolled', header: 'Enrolled / Capacity', render: (c) => `${c.enrolledCount} / ${c.capacity}` },
            { key: 'fillRate', header: 'Fill Rate', render: (c) => `${c.fillRate}%` },
          ]}
        />
      </div>
    </div>
  );
}
