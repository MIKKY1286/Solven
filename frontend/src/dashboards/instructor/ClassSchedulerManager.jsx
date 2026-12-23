import { useEffect, useState } from 'react';
import { Plus, ExternalLink, Edit2, XCircle, Trash2 } from 'lucide-react';
import { GoogleMeetIcon } from '../../components/common/BrandIcons';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import DataTable from '../../components/tables/DataTable';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormControls';
import { useToast } from '../../context/ToastContext';
import { confirmAction } from '../../utils/confirm';
import { formatDate, extractApiError } from '../../utils/formatters';

export default function ClassSchedulerManager() {
  const [sessions, setSessions] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const emptyForm = {
    title: '',
    description: '',
    cohortId: '',
    scheduledDate: '',
    startTime: '19:00 WAT',
    durationMinutes: 90,
    meetLink: '',
    autoGenerateMeet: false,
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([api.get('/classes'), api.get('/cohorts')]);
      setSessions(sRes.data.data || []);
      setCohorts(cRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, cohortId: cohorts[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      title: s.title,
      description: s.description || '',
      cohortId: s.cohort?._id || '',
      scheduledDate: s.scheduledDate ? new Date(s.scheduledDate).toISOString().slice(0, 10) : '',
      startTime: s.startTime,
      durationMinutes: s.durationMinutes,
      meetLink: s.meetLink,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        await api.patch(`/classes/${editing._id}`, form);
        toast.success('Class session updated and cohort notified.');
      } else {
        await api.post('/classes', form);
        toast.success('Live class scheduled and students notified.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (s) => {
    const ok = await confirmAction({
      title: 'Cancel this live class?',
      text: `Students in ${s.cohort?.name} will be notified that "${s.title}" is cancelled.`,
      confirmButtonText: 'Cancel Class',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.patch(`/classes/${s._id}`, { status: 'cancelled' });
      toast.success('Class session cancelled.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async (s) => {
    const ok = await confirmAction({
      title: 'Delete this class session?',
      text: `Permanently remove "${s.title}" from the class schedule?`,
      confirmButtonText: 'Delete Session',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/classes/${s._id}`);
      toast.info('Class session deleted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Class Sessions</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Schedule live Google Meet sessions and manage cohort timetables.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Schedule Live Class
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={sessions}
        emptyTitle="No class sessions scheduled"
        emptyDescription="Click 'Schedule Live Class' to create a Google Meet session for your cohort."
        columns={[
          {
            key: 'title',
            header: 'Session',
            render: (s) => (
              <div>
                <p className="font-semibold text-[#18246A]">{s.title}</p>
                <p className="text-xs text-[#6B7299]">{s.cohort?.name} • {s.instructor?.fullName}</p>
              </div>
            ),
          },
          {
            key: 'date',
            header: 'Date & Time',
            render: (s) => (
              <div className="text-xs">
                <p className="font-semibold text-[#18246A]">{formatDate(s.scheduledDate)}</p>
                <p className="text-[#6B7299]">{s.startTime} ({s.durationMinutes}m)</p>
              </div>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (s) => (
              <Badge tone={s.status === 'cancelled' ? 'red' : s.status === 'completed' ? 'slate' : 'emerald'}>
                {s.status.toUpperCase()}
              </Badge>
            ),
          },
          {
            key: 'meet',
            header: 'Google Meet',
            render: (s) => (
              <a
                href={s.meetLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B44CC] hover:underline"
              >
                <GoogleMeetIcon className="h-4 w-4" /> Open Meet <ExternalLink className="h-3 w-3" />
              </a>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (s) => (
              <div className="inline-flex items-center gap-1.5">
                <Button size="xs" variant="secondary" onClick={() => openEdit(s)}>
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                {s.status !== 'cancelled' ? (
                  <Button size="xs" variant="ghost" onClick={() => handleCancel(s)} title="Cancel class">
                    <XCircle className="h-3.5 w-3.5 text-amber-600" />
                  </Button>
                ) : (
                  <Button size="xs" variant="ghost" onClick={() => handleDelete(s)} title="Delete cancelled class">
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class Session' : 'Schedule Live Class Session'}
        subtitle="Attach a verified Google Meet link so enrolled students can join directly."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <InputField
            label="Class Title"
            required
            placeholder="Week 4: React Hooks & State Architecture"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <SelectField
            label="Cohort"
            required
            disabled={Boolean(editing)}
            value={form.cohortId}
            onChange={(e) => setForm({ ...form, cohortId: e.target.value })}
          >
            <option value="">Select Cohort</option>
            {cohorts.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.code})
              </option>
            ))}
          </SelectField>
          <div className="grid gap-4 sm:grid-cols-3">
            <InputField
              label="Date"
              type="date"
              required
              value={form.scheduledDate}
              onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
            />
            <InputField
              label="Start Time"
              required
              placeholder="19:00 WAT"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
            <InputField
              label="Duration (mins)"
              type="number"
              min={15}
              max={480}
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
            />
          </div>
          {!editing && (
            <label className="flex items-center gap-2.5 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] px-3.5 py-2.5 text-xs font-semibold text-[#182046]">
              <input
                type="checkbox"
                checked={Boolean(form.autoGenerateMeet)}
                onChange={(e) => setForm({ ...form, autoGenerateMeet: e.target.checked })}
                className="h-4 w-4 rounded text-[#2B44CC]"
              />
              Auto-generate Google Meet link via Google Calendar API
            </label>
          )}
          {!form.autoGenerateMeet && (
            <InputField
              label="Google Meet Link"
              type="url"
              required={!form.autoGenerateMeet}
              placeholder="https://meet.google.com/xxx-yyyy-zzz"
              value={form.meetLink}
              onChange={(e) => setForm({ ...form, meetLink: e.target.value })}
            />
          )}
          <TextareaField
            label="Description / Agenda"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Update Session' : 'Schedule Class'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
