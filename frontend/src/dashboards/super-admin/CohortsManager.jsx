import { useEffect, useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField } from '../../components/forms/FormControls';
import { useToast } from '../../context/ToastContext';
import { formatDate, extractApiError } from '../../utils/formatters';

export default function CohortsManager() {
  const [cohorts, setCohorts] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const emptyForm = {
    name: '',
    code: '',
    programme: '',
    startDate: '',
    endDate: '',
    registrationDeadline: '',
    capacity: 40,
    feeOverride: '',
    scheduleSummary: 'Tue & Thu • 7:00 PM WAT (Live via Google Meet)',
    instructors: [],
    status: 'upcoming',
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, pRes, iRes] = await Promise.all([
        api.get('/cohorts'),
        api.get('/programmes'),
        api.get('/instructors').catch(() => ({ data: { data: [] } })),
      ]);
      setCohorts(cRes.data.data || []);
      setProgrammes(pRes.data.data || []);
      setInstructors(iRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      code: c.code,
      programme: c.programme?._id || '',
      startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 10) : '',
      endDate: c.endDate ? new Date(c.endDate).toISOString().slice(0, 10) : '',
      registrationDeadline: c.registrationDeadline
        ? new Date(c.registrationDeadline).toISOString().slice(0, 10)
        : '',
      capacity: c.capacity,
      feeOverride: c.feeOverride ?? '',
      scheduleSummary: c.scheduleSummary || '',
      instructors: (c.instructors || []).map((i) => i._id),
      status: c.status,
    });
    setOpen(true);
  };

  const toggleInstructor = (userId) => {
    setForm((prev) => ({
      ...prev,
      instructors: prev.instructors.includes(userId)
        ? prev.instructors.filter((x) => x !== userId)
        : [...prev.instructors, userId],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        feeOverride: form.feeOverride === '' ? null : Number(form.feeOverride),
      };
      if (editing) {
        await api.patch(`/cohorts/${editing._id}`, payload);
        toast.success('Cohort updated.');
      } else {
        await api.post('/cohorts', payload);
        toast.success('Cohort created.');
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Cohorts</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Create intake cohorts, configure seats & dates, and assign instructors.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm({ ...emptyForm, programme: programmes[0]?._id || '' });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Create Cohort
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={cohorts}
        emptyTitle="No cohorts created"
        columns={[
          {
            key: 'name',
            header: 'Cohort',
            render: (c) => (
              <div>
                <p className="font-semibold text-[#18246A]">{c.name}</p>
                <p className="font-mono text-xs text-[#2B44CC]">{c.code}</p>
              </div>
            ),
          },
          { key: 'programme', header: 'Programme', render: (c) => c.programme?.title || '—' },
          {
            key: 'dates',
            header: 'Schedule',
            render: (c) => (
              <div className="text-xs">
                <p>{formatDate(c.startDate)} – {formatDate(c.endDate)}</p>
                <p className="text-[#6B7299]">Deadline: {formatDate(c.registrationDeadline)}</p>
              </div>
            ),
          },
          {
            key: 'capacity',
            header: 'Enrolment',
            render: (c) => `${c.enrolledCount || 0} / ${c.capacity}`,
          },
          {
            key: 'instructors',
            header: 'Instructors',
            render: (c) =>
              c.instructors?.length
                ? c.instructors.map((i) => i.fullName).join(', ')
                : 'Unassigned',
          },
          {
            key: 'status',
            header: 'Status',
            render: (c) => (
              <Badge tone={c.status === 'active' ? 'emerald' : c.status === 'upcoming' ? 'blue' : 'slate'}>
                {c.status.toUpperCase()}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (c) => (
              <Button size="xs" variant="secondary" onClick={() => openEdit(c)}>
                <Edit2 className="h-3.5 w-3.5" /> Edit
              </Button>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Cohort' : 'Create Cohort'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Cohort Name" required placeholder="Frontend Cohort 02" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <InputField label="Cohort Code" required placeholder="SOL-FE-2027-Q2" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Programme" required value={form.programme} onChange={(e) => setForm({ ...form, programme: e.target.value })}>
              <option value="">Select Programme</option>
              {programmes.map((p) => (
                <option key={p._id} value={p._id}>{p.title}</option>
              ))}
            </SelectField>
            <SelectField label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </SelectField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <InputField label="Start Date" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <InputField label="End Date" type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            <InputField label="Reg. Deadline" type="date" required value={form.registrationDeadline} onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Capacity (Seats)" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            <InputField label="Fee Override (Optional)" type="number" placeholder="Leave empty for programme fee" value={form.feeOverride} onChange={(e) => setForm({ ...form, feeOverride: e.target.value })} />
          </div>
          <InputField label="Schedule Summary" value={form.scheduleSummary} onChange={(e) => setForm({ ...form, scheduleSummary: e.target.value })} />

          {instructors.length > 0 && (
            <div>
              <label className="solven-label">Assign Instructors</label>
              <div className="grid gap-2 rounded-lg border border-[#E1E5FA] p-3 sm:grid-cols-2">
                {instructors.map((inst) => {
                  const uid = inst.user?._id;
                  return (
                    <label key={uid} className="flex items-center gap-2 text-xs text-[#3B4266]">
                      <input
                        type="checkbox"
                        checked={form.instructors.includes(uid)}
                        onChange={() => toggleInstructor(uid)}
                      />
                      <span>{inst.user?.fullName} ({inst.professionalTitle})</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Cohort</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
