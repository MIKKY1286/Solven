import { useEffect, useState } from 'react';
import { CheckSquare, Megaphone, Award, Download, Copy, Save, KeyRound, Receipt } from 'lucide-react';
import api, { API_BASE_URL } from '../../services/api';
import StatCard from '../../components/cards/StatCard';
import DataTable from '../../components/tables/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { InputField } from '../../components/forms/FormControls';
import { LoadingSpinner, EmptyState, Avatar } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ATTENDANCE_STATUS_META, PAYMENT_STATUS_META } from '../../constants';
import { formatDate, formatCurrency, extractApiError } from '../../utils/formatters';

export function StudentAttendance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/attendance/me')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  const summary = data?.summary || { total: 0, present: 0, late: 0, absent: 0, excused: 0, attendancePercentage: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Attendance</h1>
        <p className="mt-1 text-sm text-[#6B7299]">Your live class participation and attendance record.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Attendance Rate" value={`${summary.attendancePercentage}%`} icon={CheckSquare} />
        <StatCard label="Present" value={summary.present} accent="emerald" />
        <StatCard label="Late" value={summary.late} accent="amber" />
        <StatCard label="Absent / Excused" value={`${summary.absent} / ${summary.excused}`} accent="navy" />
      </div>

      <DataTable
        data={data?.records || []}
        emptyTitle="No attendance recorded yet"
        emptyDescription="Attendance records marked by your instructors for live sessions will appear here."
        columns={[
          { key: 'session', header: 'Class Session', render: (r) => r.classSession?.title || '—' },
          { key: 'date', header: 'Date', render: (r) => formatDate(r.classSession?.scheduledDate) },
          { key: 'cohort', header: 'Cohort', render: (r) => r.cohort?.name || '—' },
          {
            key: 'status',
            header: 'Status',
            render: (r) => {
              const m = ATTENDANCE_STATUS_META[r.status] || { label: r.status, tone: 'slate' };
              return <Badge tone={m.tone}>{m.label}</Badge>;
            },
          },
          { key: 'remarks', header: 'Remarks', render: (r) => r.remarks || '—' },
        ]}
      />
    </div>
  );
}

export function StudentAnnouncements() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/announcements')
      .then((res) => setItems(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Announcements</h1>
        <p className="mt-1 text-sm text-[#6B7299]">Updates from your instructors and SOLVENN administration.</p>
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements" description="Academy and cohort updates will appear here." />
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
            <div key={a._id} className="solven-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone={a.scope === 'academy' ? 'navy' : 'emerald'}>
                    {a.scope === 'academy' ? 'Academy-Wide' : a.cohort?.name || 'Cohort'}
                  </Badge>
                  {a.priority !== 'normal' && (
                    <Badge tone={a.priority === 'urgent' ? 'red' : 'amber'}>{a.priority.toUpperCase()}</Badge>
                  )}
                </div>
                <span className="text-xs text-[#6B7299]">{formatDate(a.createdAt)}</span>
              </div>
              <h3 className="mt-3 font-heading text-lg font-bold text-[#18246A]">{a.title}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3B4266]">{a.body}</p>
              <p className="mt-4 text-xs text-[#6B7299]">Posted by {a.author?.fullName}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentCertificates() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/certificates')
      .then((res) => setCerts(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const copyLink = (url) => {
    navigator.clipboard.writeText(url);
    toast.success('Verification URL copied to clipboard.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">My Certificates</h1>
        <p className="mt-1 text-sm text-[#6B7299]">Download official PDF credentials and share verification links.</p>
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates issued yet"
          description="Upon completing your programme requirements, SOLVENN administration will issue your verifiable certificate here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {certs.map((c) => (
            <div key={c._id} className="solven-card overflow-hidden">
              <div className="bg-[#18246A] px-6 py-4 text-white">
                <span className="font-mono text-xs text-[#F05A1F]">{c.certificateId}</span>
                <h3 className="mt-1 font-heading text-lg font-bold text-white">{c.programmeName}</h3>
                <p className="text-xs text-slate-300">Completed {formatDate(c.completionDate)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 p-5">
                <a
                  href={`${API_BASE_URL}/certificates/download/${encodeURIComponent(c.certificateId)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button size="sm">
                    <Download className="h-4 w-4" /> Download PDF
                  </Button>
                </a>
                <Button size="sm" variant="secondary" onClick={() => copyLink(c.verificationUrl)}>
                  <Copy className="h-4 w-4" /> Copy Verify Link
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentProfile() {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.emailNotifications !== false
  );
  const [saving, setSaving] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPw, setChangingPw] = useState(false);
  const [myPayments, setMyPayments] = useState([]);

  useEffect(() => {
    if (user?.role === 'student') {
      api
        .get('/payments/me')
        .then((res) => setMyPayments(res.data.data || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    try {
      setChangingPw(true);
      await api.post('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setChangingPw(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.patch('/auth/profile', {
        fullName,
        phone,
        preferences: { emailNotifications },
      });
      await refreshProfile();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      await api.post('/auth/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshProfile();
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Profile & Preferences</h1>
        <p className="mt-1 text-sm text-[#6B7299]">Manage your personal details and notification preferences.</p>
      </div>

      <div className="solven-card p-6">
        <div className="flex items-center gap-4 border-b border-[#E1E5FA] pb-5">
          <Avatar src={user?.avatarUrl} name={user?.fullName} size="xl" />
          <div>
            <p className="font-heading text-base font-bold text-[#18246A]">{user?.fullName}</p>
            <p className="text-xs text-[#6B7299]">{user?.email}</p>
            <label className="mt-2 inline-block cursor-pointer text-xs font-semibold text-[#2B44CC] hover:underline">
              Upload new profile photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <InputField label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <InputField label="Email Address" value={user?.email || ''} disabled />
          <InputField label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label className="flex items-center gap-2.5 pt-2 text-sm text-[#3B4266]">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#2B44CC] focus:ring-[#2B44CC]"
            />
            Receive email notifications for live classes, assignments, grades, and announcements
          </label>
          <div className="pt-2">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </div>
        </form>
      </div>

      {/* Password & Security */}
      <div className="solven-card p-6">
        <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#18246A]">
          <KeyRound className="h-4 w-4 text-[#2B44CC]" /> Account Security & Password
        </h2>
        <p className="mt-1 text-xs text-[#6B7299]">
          Update your password or set a password for email sign-in.
        </p>
        <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
          <InputField
            label="Current Password (leave blank if you signed up with Google only)"
            type="password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="New Password"
              type="password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            />
            <InputField
              label="Confirm New Password"
              type="password"
              required
              minLength={8}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            />
          </div>
          <Button type="submit" variant="navy" loading={changingPw}>
            <KeyRound className="h-4 w-4" /> Update Password
          </Button>
        </form>
      </div>

      {/* Student Tuition Payments & Receipts */}
      {user?.role === 'student' && (
        <div className="solven-card p-6">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#18246A]">
            <Receipt className="h-4 w-4 text-[#2B44CC]" /> My Tuition Payments & Receipts
          </h2>
          {myPayments.length === 0 ? (
            <p className="mt-3 text-xs text-[#6B7299]">No payment transactions recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {myPayments.map((p) => {
                const m = PAYMENT_STATUS_META[p.status] || { label: p.status, tone: 'slate' };
                return (
                  <div
                    key={p._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF]/60 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#18246A]">
                        {formatCurrency(p.amount, p.currency)} • {p.programme?.title || 'SOLVENN Tuition'}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6B7299]">
                        {p.receiptNumber || p.reference} • {formatDate(p.paidAt || p.createdAt)}
                      </p>
                    </div>
                    <Badge tone={m.tone}>{m.label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
