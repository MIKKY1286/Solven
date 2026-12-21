import { useEffect, useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { InputField, TextareaField } from '../../components/forms/FormControls';
import { Avatar } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';

export default function InstructorsManager() {
  const [instructors, setInstructors] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const emptyForm = {
    fullName: '',
    email: '',
    phone: '',
    password: '',
    professionalTitle: '',
    bio: '',
    expertiseText: 'React, TypeScript, Node.js',
    yearsExperience: 5,
    published: true,
    cohortIds: [],
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const [iRes, cRes] = await Promise.all([api.get('/instructors'), api.get('/cohorts')]);
      setInstructors(iRes.data.data || []);
      setCohorts(cRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (inst) => {
    setEditing(inst);
    setForm({
      fullName: inst.user?.fullName || '',
      email: inst.user?.email || '',
      phone: inst.user?.phone || '',
      password: '',
      professionalTitle: inst.professionalTitle || '',
      bio: inst.bio || '',
      expertiseText: (inst.expertise || []).join(', '),
      yearsExperience: inst.yearsExperience || 3,
      published: Boolean(inst.published),
      cohortIds: (inst.assignedCohorts || []).map((c) => c._id),
    });
    setOpen(true);
  };

  const toggleCohort = (cid) => {
    setForm((prev) => ({
      ...prev,
      cohortIds: prev.cohortIds.includes(cid)
        ? prev.cohortIds.filter((x) => x !== cid)
        : [...prev.cohortIds, cid],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password || undefined,
        professionalTitle: form.professionalTitle,
        bio: form.bio,
        expertise: form.expertiseText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        yearsExperience: Number(form.yearsExperience),
        published: Boolean(form.published),
        cohortIds: form.cohortIds,
      };
      if (editing) {
        await api.patch(`/instructors/${editing._id}`, payload);
        toast.success('Instructor profile updated.');
      } else {
        await api.post('/instructors', payload);
        toast.success('Instructor account created.');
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
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Instructors</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Provision instructor accounts, assign cohorts, and control public website visibility.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm(emptyForm);
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Instructor
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={instructors}
        emptyTitle="No instructors provisioned yet"
        columns={[
          {
            key: 'name',
            header: 'Instructor',
            render: (i) => (
              <div className="flex items-center gap-3">
                <Avatar src={i.avatarUrl || i.user?.avatarUrl} name={i.user?.fullName} size="sm" />
                <div>
                  <p className="font-semibold text-[#18246A]">{i.user?.fullName}</p>
                  <p className="text-xs text-[#6B7299]">{i.professionalTitle} • {i.user?.email}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'cohorts',
            header: 'Assigned Cohorts',
            render: (i) =>
              i.assignedCohorts?.length
                ? i.assignedCohorts.map((c) => c.code).join(', ')
                : 'None assigned',
          },
          {
            key: 'published',
            header: 'Public Profile',
            render: (i) => (
              <Badge tone={i.published ? 'emerald' : 'slate'}>
                {i.published ? 'Published' : 'Hidden'}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (i) => (
              <Button size="xs" variant="secondary" onClick={() => openEdit(i)}>
                <Edit2 className="h-3.5 w-3.5" /> Manage
              </Button>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Instructor' : 'Add Instructor'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <InputField label="Email" type="email" required disabled={Boolean(editing)} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Professional Title" required placeholder="Senior Frontend Engineer" value={form.professionalTitle} onChange={(e) => setForm({ ...form, professionalTitle: e.target.value })} />
            {!editing ? (
              <InputField label="Temporary Password" type="password" required minLength={8} placeholder="Min 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            ) : (
              <InputField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            )}
          </div>
          <TextareaField label="Short Biography" required rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Areas of Expertise (comma-separated)" value={form.expertiseText} onChange={(e) => setForm({ ...form, expertiseText: e.target.value })} />
            <InputField label="Years Experience" type="number" min={0} value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-[#3B4266]">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            Publish profile on public website
          </label>
          {cohorts.length > 0 && (
            <div>
              <label className="solven-label">Assigned Cohorts</label>
              <div className="grid gap-2 rounded-lg border border-[#E1E5FA] p-3 sm:grid-cols-2">
                {cohorts.map((c) => (
                  <label key={c._id} className="flex items-center gap-2 text-xs text-[#3B4266]">
                    <input type="checkbox" checked={form.cohortIds.includes(c._id)} onChange={() => toggleCohort(c._id)} />
                    <span>{c.name} ({c.code})</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Instructor</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
