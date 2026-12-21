import { useEffect, useState } from 'react';
import { Save, CheckSquare } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import { SelectField } from '../../components/forms/FormControls';
import { LoadingSpinner, EmptyState, Avatar } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { formatDate, extractApiError } from '../../utils/formatters';

export default function AttendanceManager() {
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/classes')
      .then((res) => {
        const list = res.data.data || [];
        setSessions(list);
        if (list[0]) setSelectedSessionId(list[0]._id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedSessionId) return;
    setLoadingRoster(true);
    api
      .get(`/attendance/session/${selectedSessionId}`)
      .then((res) => {
        const rows = (res.data.data?.roster || []).map((r) => ({
          student: r.student,
          status: r.status || 'present',
          remarks: r.remarks || '',
        }));
        setRoster(rows);
      })
      .catch((err) => toast.error(extractApiError(err)))
      .finally(() => setLoadingRoster(false));
  }, [selectedSessionId, toast]);

  const updateRow = (studentId, field, value) => {
    setRoster((prev) =>
      prev.map((r) => (r.student._id === studentId ? { ...r, [field]: value } : r))
    );
  };

  const handleSave = async () => {
    if (!selectedSessionId || !roster.length) return;
    try {
      setSaving(true);
      await api.post('/attendance/mark', {
        classSessionId: selectedSessionId,
        records: roster.map((r) => ({
          studentId: r.student._id,
          status: r.status,
          remarks: r.remarks,
        })),
      });
      toast.success('Session attendance saved (duplicate records prevented automatically).');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Attendance Management</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Select a class session to record Present, Late, Excused, or Absent status per student.
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="w-full sm:w-80">
            <SelectField
              label="Class Session"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
            >
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.title} — {formatDate(s.scheduledDate)} ({s.cohort?.code})
                </option>
              ))}
            </SelectField>
          </div>
        )}
      </div>

      {loading || loadingRoster ? (
        <LoadingSpinner />
      ) : !sessions.length ? (
        <EmptyState
          icon={CheckSquare}
          title="No class sessions available"
          description="Schedule a live class session first to mark cohort attendance."
        />
      ) : roster.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No enrolled students in this cohort"
          description="Approved students enrolled in this session's cohort will appear here."
        />
      ) : (
        <div className="solven-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E1E5FA] text-left text-sm">
              <thead className="bg-[#F6F7FF]">
                <tr>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase text-[#6B7299]">Student</th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase text-[#6B7299]">Status</th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase text-[#6B7299]">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E5FA] bg-white">
                {roster.map((row) => (
                  <tr key={row.student._id}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar src={row.student.avatarUrl} name={row.student.fullName} size="sm" />
                        <div>
                          <p className="font-semibold text-[#18246A]">{row.student.fullName}</p>
                          <p className="text-xs text-[#6B7299]">{row.student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {['present', 'late', 'excused', 'absent'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateRow(row.student._id, 'status', st)}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                              row.status === st
                                ? st === 'absent'
                                  ? 'bg-red-600 text-white'
                                  : st === 'late'
                                  ? 'bg-amber-500 text-white'
                                  : st === 'excused'
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-[#2B44CC] text-white'
                                : 'border border-[#E1E5FA] bg-white text-[#6B7299] hover:bg-slate-50'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <input
                        type="text"
                        placeholder="Optional note..."
                        value={row.remarks}
                        onChange={(e) => updateRow(row.student._id, 'remarks', e.target.value)}
                        className="solven-input py-1.5 text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end border-t border-[#E1E5FA] bg-[#F6F7FF] px-5 py-3.5">
            <Button loading={saving} onClick={handleSave}>
              <Save className="h-4 w-4" /> Save Attendance Sheet
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
