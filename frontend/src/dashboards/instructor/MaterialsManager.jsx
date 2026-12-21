import { useEffect, useState } from 'react';
import { Plus, Trash2, ExternalLink, Download } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import DataTable from '../../components/tables/DataTable';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormControls';
import { useToast } from '../../context/ToastContext';
import { confirmAction } from '../../utils/confirm';
import { formatDate, extractApiError } from '../../utils/formatters';

export default function MaterialsManager() {
  const [materials, setMaterials] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    cohortId: '',
    resourceType: 'pdf',
    externalUrl: '',
  });
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, cRes] = await Promise.all([api.get('/materials'), api.get('/cohorts')]);
      setMaterials(mRes.data.data || []);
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
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('cohortId', form.cohortId);
      fd.append('resourceType', form.resourceType);
      if (form.externalUrl.trim()) fd.append('externalUrl', form.externalUrl.trim());
      if (file) fd.append('file', file);

      await api.post('/materials', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Learning material published.');
      setOpen(false);
      setFile(null);
      setForm({ title: '', description: '', cohortId: cohorts[0]?._id || '', resourceType: 'pdf', externalUrl: '' });
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m) => {
    const ok = await confirmAction({
      title: 'Delete learning material?',
      text: `"${m.title}" will be removed from the cohort library.`,
      confirmButtonText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/materials/${m._id}`);
      toast.success('Material deleted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Learning Materials</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Upload PDFs, documents, images, source code, ZIP packages, videos, or curated links.
          </p>
        </div>
        <Button
          onClick={() => {
            setForm((f) => ({ ...f, cohortId: f.cohortId || cohorts[0]?._id || '' }));
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Material
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={materials}
        emptyTitle="No learning materials uploaded"
        columns={[
          {
            key: 'title',
            header: 'Resource',
            render: (m) => (
              <div>
                <p className="font-semibold text-[#18246A]">{m.title}</p>
                <p className="text-xs text-[#6B7299]">{m.description || m.fileName || '—'}</p>
              </div>
            ),
          },
          { key: 'cohort', header: 'Cohort', render: (m) => m.cohort?.name || '—' },
          {
            key: 'type',
            header: 'Type',
            render: (m) => <Badge tone="emerald">{m.resourceType.toUpperCase()}</Badge>,
          },
          { key: 'date', header: 'Uploaded', render: (m) => formatDate(m.createdAt) },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (m) => (
              <div className="inline-flex items-center gap-2">
                {(m.fileUrl || m.externalUrl) && (
                  <a
                    href={m.fileUrl || m.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2B44CC] hover:underline"
                  >
                    {m.fileUrl ? <Download className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                    Open
                  </a>
                )}
                <Button size="xs" variant="ghost" onClick={() => handleDelete(m)}>
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Upload Learning Material">
        <form onSubmit={handleSubmit} className="space-y-4">
          <InputField
            label="Title"
            required
            placeholder="Express Middleware Architecture Guide"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Cohort"
              required
              value={form.cohortId}
              onChange={(e) => setForm({ ...form, cohortId: e.target.value })}
            >
              <option value="">Select Cohort</option>
              {cohorts.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </SelectField>
            <SelectField
              label="Resource Type"
              value={form.resourceType}
              onChange={(e) => setForm({ ...form, resourceType: e.target.value })}
            >
              <option value="pdf">PDF Document</option>
              <option value="document">Word / Slides / Text</option>
              <option value="code">Source Code</option>
              <option value="zip">ZIP Archive</option>
              <option value="image">Image / Diagram</option>
              <option value="video">Video</option>
              <option value="link">External Resource Link</option>
            </SelectField>
          </div>
          {form.resourceType !== 'link' ? (
            <div>
              <label className="solven-label">Upload File (Cloudinary — max 25MB)</label>
              <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="solven-input" />
            </div>
          ) : null}
          <InputField
            label="External Resource URL (Optional if file uploaded)"
            type="url"
            placeholder="https://..."
            value={form.externalUrl}
            onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
          />
          <TextareaField
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish Material</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
