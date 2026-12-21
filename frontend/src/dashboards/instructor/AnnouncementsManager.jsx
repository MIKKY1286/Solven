import { useEffect, useState } from 'react';
import { Plus, Trash2, Megaphone } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormControls';
import { LoadingSpinner, EmptyState } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLES } from '../../constants';
import { confirmAction } from '../../utils/confirm';
import { formatDateTime, extractApiError } from '../../utils/formatters';

export default function AnnouncementsManager() {
  const { user } = useAuth();
  const isInstructor = user?.role === ROLES.INSTRUCTOR;
  const [items, setItems] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    scope: isInstructor ? 'cohort' : 'academy',
    cohortId: '',
    priority: 'normal',
    pinned: false,
  });
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([api.get('/announcements'), api.get('/cohorts')]);
      setItems(aRes.data.data || []);
      setCohorts(cRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post('/announcements', {
        ...form,
        scope: isInstructor ? 'cohort' : form.scope,
        cohortId: form.scope === 'cohort' || isInstructor ? form.cohortId : null,
      });
      toast.success('Announcement published and notifications dispatched.');
      setOpen(false);
      setForm({ title: '', body: '', scope: isInstructor ? 'cohort' : 'academy', cohortId: cohorts[0]?._id || '', priority: 'normal', pinned: false });
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a) => {
    const ok = await confirmAction({
      title: 'Delete announcement?',
      text: `Remove "${a.title}" permanently?`,
      confirmButtonText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await api.delete(`/announcements/${a._id}`);
    toast.success('Announcement deleted.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Announcements</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Publish important academy-wide or cohort-specific updates with automated notifications.
          </p>
        </div>
        <Button
          onClick={() => {
            setForm((f) => ({ ...f, cohortId: f.cohortId || cohorts[0]?._id || '' }));
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New Announcement
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements yet" />
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
            <div key={a._id} className="solven-card flex items-start justify-between gap-4 p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={a.scope === 'academy' ? 'navy' : 'emerald'}>
                    {a.scope === 'academy' ? 'Academy-Wide' : a.cohort?.name || 'Cohort'}
                  </Badge>
                  {a.priority !== 'normal' && (
                    <Badge tone={a.priority === 'urgent' ? 'red' : 'amber'}>{a.priority.toUpperCase()}</Badge>
                  )}
                  <span className="text-xs text-[#6B7299]">{formatDateTime(a.createdAt)}</span>
                </div>
                <h3 className="mt-2 font-heading text-lg font-bold text-[#18246A]">{a.title}</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm text-[#3B4266]">{a.body}</p>
                <p className="mt-3 text-xs text-[#6B7299]">Author: {a.author?.fullName}</p>
              </div>
              <Button size="xs" variant="ghost" onClick={() => handleDelete(a)}>
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Publish Announcement">
        <form onSubmit={handleSubmit} className="space-y-4">
          <InputField
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {!isInstructor && (
              <SelectField
                label="Audience Scope"
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value })}
              >
                <option value="academy">Academy-Wide</option>
                <option value="cohort">Specific Cohort</option>
              </SelectField>
            )}
            {(isInstructor || form.scope === 'cohort') && (
              <SelectField
                label="Target Cohort"
                required
                value={form.cohortId}
                onChange={(e) => setForm({ ...form, cohortId: e.target.value })}
              >
                <option value="">Select Cohort</option>
                {cohorts.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </SelectField>
            )}
            <SelectField
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </SelectField>
          </div>
          <TextareaField
            label="Announcement Message"
            required
            rows={5}
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
