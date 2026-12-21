import { useEffect, useState } from 'react';
import { Plus, Edit2, Layers, Trash2 } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { InputField, TextareaField, SelectField } from '../../components/forms/FormControls';
import { LoadingSpinner } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { confirmAction } from '../../utils/confirm';
import { formatCurrency, extractApiError } from '../../utils/formatters';

export default function ProgrammesManager() {
  const [programmes, setProgrammes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [curriculumProg, setCurriculumProg] = useState(null);
  const [newMod, setNewMod] = useState({ title: '', summary: '' });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const emptyForm = {
    title: '',
    shortDescription: '',
    description: '',
    level: 'Beginner to Intermediate',
    durationWeeks: 16,
    durationLabel: '16 Weeks (4 Months)',
    fee: 250000,
    currency: 'NGN',
    depositAmount: 125000,
    allowDeposit: true,
    allowInstalments: true,
    instalmentCount: 2,
    technologiesText: 'React, JavaScript, Tailwind CSS',
    outcomesText: 'Build production applications',
    published: true,
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/programmes');
      setProgrammes(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title,
      shortDescription: p.shortDescription,
      description: p.description,
      level: p.level,
      durationWeeks: p.durationWeeks,
      durationLabel: p.durationLabel,
      fee: p.fee,
      currency: p.currency || 'NGN',
      depositAmount: p.paymentOptions?.depositAmount || 0,
      allowDeposit: p.paymentOptions?.allowDeposit !== false,
      allowInstalments: Boolean(p.paymentOptions?.allowInstalments),
      instalmentCount: p.paymentOptions?.instalmentCount || 2,
      technologiesText: (p.technologies || []).join(', '),
      outcomesText: (p.outcomes || []).join('\n'),
      published: p.published,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        title: form.title,
        shortDescription: form.shortDescription,
        description: form.description,
        level: form.level,
        durationWeeks: Number(form.durationWeeks),
        durationLabel: form.durationLabel,
        fee: Number(form.fee),
        currency: form.currency,
        paymentOptions: {
          allowFullPayment: true,
          allowDeposit: Boolean(form.allowDeposit),
          depositAmount: Number(form.depositAmount) || 0,
          allowInstalments: Boolean(form.allowInstalments),
          instalmentCount: Number(form.instalmentCount) || 2,
        },
        technologies: form.technologiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        outcomes: form.outcomesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        published: Boolean(form.published),
      };

      if (editing) {
        await api.patch(`/programmes/${editing._id}`, payload);
        toast.success('Programme updated.');
      } else {
        await api.post('/programmes', payload);
        toast.success('Programme created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!curriculumProg || !newMod.title.trim()) return;
    try {
      await api.post(`/programmes/${curriculumProg._id}/modules`, newMod);
      toast.success('Curriculum module added.');
      setNewMod({ title: '', summary: '' });
      const res = await api.get(`/programmes/${curriculumProg._id}`);
      setCurriculumProg(res.data.data);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDeleteModule = async (modId) => {
    const ok = await confirmAction({ title: 'Delete this module?', variant: 'danger', confirmButtonText: 'Delete' });
    if (!ok) return;
    await api.delete(`/programmes/${curriculumProg._id}/modules/${modId}`);
    const res = await api.get(`/programmes/${curriculumProg._id}`);
    setCurriculumProg(res.data.data);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Programmes & Curricula</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Configure academy programmes, pricing, payment structures, and editable module syllabi.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm(emptyForm);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New Programme
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {programmes.map((p) => (
            <div key={p._id} className="solven-card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-lg font-bold text-[#18246A]">{p.title}</h2>
                    <Badge tone={p.published ? 'emerald' : 'slate'}>
                      {p.published ? 'Published' : 'Draft'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#6B7299]">
                    {p.durationLabel} • {p.modules?.length || 0} Modules • {p.cohortCount || 0} Cohorts
                  </p>
                </div>
                <p className="font-heading text-lg font-extrabold text-[#2B44CC]">
                  {formatCurrency(p.fee, p.currency)}
                </p>
              </div>
              <p className="mt-3 text-sm text-[#3B4266]">{p.shortDescription}</p>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E1E5FA] pt-4">
                <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                  <Edit2 className="h-3.5 w-3.5" /> Edit Programme & Pricing
                </Button>
                <Button size="sm" variant="mint" onClick={() => setCurriculumProg(p)}>
                  <Layers className="h-3.5 w-3.5" /> Manage Curriculum ({p.modules?.length || 0})
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Programme Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.title}` : 'Create Programme'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Programme Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <SelectField label="Level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              <option value="Beginner to Intermediate">Beginner to Intermediate</option>
              <option value="Intermediate">Intermediate</option>
              <option value="All Levels">All Levels</option>
              <option value="Advanced">Advanced</option>
            </SelectField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <InputField label="Duration Label" required value={form.durationLabel} onChange={(e) => setForm({ ...form, durationLabel: e.target.value })} />
            <InputField label="Duration (Weeks)" type="number" min={1} value={form.durationWeeks} onChange={(e) => setForm({ ...form, durationWeeks: e.target.value })} />
            <InputField label="Tuition Fee" type="number" min={0} required value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <InputField label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            <InputField label="Deposit Amount" type="number" min={0} value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: e.target.value })} />
            <InputField label="Instalment Count" type="number" min={2} max={12} value={form.instalmentCount} onChange={(e) => setForm({ ...form, instalmentCount: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-[#3B4266]">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.allowDeposit} onChange={(e) => setForm({ ...form, allowDeposit: e.target.checked })} /> Allow Deposit
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.allowInstalments} onChange={(e) => setForm({ ...form, allowInstalments: e.target.checked })} /> Allow Instalments
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published on Public Site
            </label>
          </div>
          <InputField label="Short Description" required value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          <TextareaField label="Full Description" required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <InputField label="Technologies (comma-separated)" value={form.technologiesText} onChange={(e) => setForm({ ...form, technologiesText: e.target.value })} />
          <TextareaField label="Learning Outcomes (one per line)" rows={3} value={form.outcomesText} onChange={(e) => setForm({ ...form, outcomesText: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Programme</Button>
          </div>
        </form>
      </Modal>

      {/* Curriculum Modules Modal */}
      <Modal
        open={Boolean(curriculumProg)}
        onClose={() => setCurriculumProg(null)}
        title={`Curriculum — ${curriculumProg?.title || ''}`}
        size="lg"
      >
        <form onSubmit={handleAddModule} className="mb-5 grid gap-3 rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] p-4 sm:grid-cols-12">
          <input
            type="text"
            required
            placeholder="New Module Title"
            value={newMod.title}
            onChange={(e) => setNewMod({ ...newMod, title: e.target.value })}
            className="solven-input sm:col-span-5"
          />
          <input
            type="text"
            placeholder="Module summary"
            value={newMod.summary}
            onChange={(e) => setNewMod({ ...newMod, summary: e.target.value })}
            className="solven-input sm:col-span-5"
          />
          <Button type="submit" size="sm" className="sm:col-span-2">Add</Button>
        </form>

        <div className="space-y-2.5">
          {(curriculumProg?.modules || []).map((m) => (
            <div key={m._id} className="flex items-start justify-between gap-3 rounded-lg border border-[#E1E5FA] p-3.5">
              <div>
                <span className="text-[11px] font-bold text-[#2B44CC]">Module {m.order}</span>
                <p className="font-semibold text-sm text-[#18246A]">{m.title}</p>
                {m.summary && <p className="text-xs text-[#6B7299]">{m.summary}</p>}
              </div>
              <Button size="xs" variant="ghost" onClick={() => handleDeleteModule(m._id)}>
                <Trash2 className="h-3.5 w-3.5 text-red-600" />
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
