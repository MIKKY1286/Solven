import { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Edit2 } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/tables/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField } from '../../components/forms/FormControls';
import { useToast } from '../../context/ToastContext';
import { ADMIN_PERMISSIONS, ROLES } from '../../constants';
import { extractApiError } from '../../utils/formatters';

export default function AdministratorsManager() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    status: 'active',
    permissions: ['manage_applications', 'manage_students', 'view_reports'],
  });
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/administrators');
      setAdmins(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const togglePerm = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key],
    }));
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      fullName: a.fullName,
      email: a.email,
      phone: a.phone || '',
      password: '',
      status: a.status,
      permissions: a.permissions || [],
    });
    setOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        await api.patch(`/users/administrators/${editing._id}`, {
          fullName: form.fullName,
          phone: form.phone,
          status: form.status,
          permissions: form.permissions,
        });
        toast.success('Administrator permissions updated.');
      } else {
        await api.post('/users/administrators', form);
        toast.success('Administrator created.');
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
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">
            Administrators & Permissions
          </h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Super Admin exclusive: create operational administrators and assign granular access scopes.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm({
              fullName: '',
              email: '',
              phone: '',
              password: '',
              status: 'active',
              permissions: ['manage_applications', 'manage_students', 'view_reports'],
            });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Create Administrator
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={admins}
        columns={[
          {
            key: 'name',
            header: 'Administrator',
            render: (a) => (
              <div>
                <p className="font-semibold text-[#18246A]">{a.fullName}</p>
                <p className="text-xs text-[#6B7299]">{a.email}</p>
              </div>
            ),
          },
          {
            key: 'role',
            header: 'Role',
            render: (a) => (
              <Badge tone={a.role === ROLES.SUPER_ADMIN ? 'navy' : 'emerald'}>
                <ShieldCheck className="h-3 w-3" /> {a.role === ROLES.SUPER_ADMIN ? 'SUPER ADMIN' : 'ADMIN'}
              </Badge>
            ),
          },
          {
            key: 'permissions',
            header: 'Assigned Permissions',
            render: (a) =>
              a.role === ROLES.SUPER_ADMIN ? (
                <span className="text-xs font-semibold text-[#2B44CC]">Unrestricted Platform Access</span>
              ) : (
                <span className="text-xs text-[#6B7299]">{(a.permissions || []).length} permissions enabled</span>
              ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (a) => <Badge tone={a.status === 'active' ? 'emerald' : 'red'}>{a.status.toUpperCase()}</Badge>,
          },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (a) =>
              a.role !== ROLES.SUPER_ADMIN ? (
                <Button size="xs" variant="secondary" onClick={() => openEdit(a)}>
                  <Edit2 className="h-3.5 w-3.5" /> Permissions
                </Button>
              ) : null,
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Administrator Permissions' : 'Create Administrator'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <InputField label="Email" type="email" required disabled={Boolean(editing)} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          {!editing ? (
            <InputField label="Temporary Password" type="password" required minLength={8} placeholder="Min 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          ) : (
            <SelectField label="Account Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="inactive">Deactivated</option>
            </SelectField>
          )}

          <div>
            <label className="solven-label">Granular Permissions</label>
            <div className="grid gap-2.5 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-4 sm:grid-cols-2">
              {ADMIN_PERMISSIONS.map((p) => (
                <label key={p.key} className="flex items-start gap-2.5 text-xs font-medium text-[#18246A]">
                  <input
                    type="checkbox"
                    checked={form.permissions.includes(p.key)}
                    onChange={() => togglePerm(p.key)}
                    className="mt-0.5 rounded text-[#2B44CC]"
                  />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Administrator</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
