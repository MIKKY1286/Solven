import { useEffect, useState } from 'react';
import { Plus, Eye, CheckCircle2, Trash2 } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import DataTable from '../../components/tables/DataTable';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormControls';
import { useToast } from '../../context/ToastContext';
import { confirmAction } from '../../utils/confirm';
import { ASSIGNMENT_STATUS_META } from '../../constants';
import { formatDateTime, extractApiError } from '../../utils/formatters';

export default function AssignmentsManager() {
  const [assignments, setAssignments] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attachment, setAttachment] = useState(null);

  const [reviewAssignment, setReviewAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [gradingSub, setGradingSub] = useState(null);
  const [gradeForm, setGradeForm] = useState({ grade: '', feedback: '' });

  const [form, setForm] = useState({
    title: '',
    instructions: '',
    cohortId: '',
    dueDate: '',
    maxScore: 100,
    allowResubmission: true,
  });
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([api.get('/assignments'), api.get('/cohorts')]);
      setAssignments(aRes.data.data || []);
      setCohorts(cRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (attachment) fd.append('attachment', attachment);
      await api.post('/assignments', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Assignment published and students notified.');
      setCreateOpen(false);
      setAttachment(null);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openSubmissions = async (a) => {
    setReviewAssignment(a);
    const res = await api.get(`/submissions/assignment/${a._id}`);
    setSubmissions(res.data.data || []);
  };

  const handleGrade = async (e) => {
    e.preventDefault();
    if (!gradingSub) return;
    try {
      setSaving(true);
      await api.patch(`/submissions/${gradingSub._id}/grade`, {
        grade: Number(gradeForm.grade),
        feedback: gradeForm.feedback,
        status: 'graded',
      });
      toast.success('Grade & feedback saved. Student notified.');
      setGradingSub(null);
      if (reviewAssignment) openSubmissions(reviewAssignment);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a) => {
    const ok = await confirmAction({
      title: 'Delete assignment?',
      text: `This will remove "${a.title}" and all linked submissions.`,
      confirmButtonText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await api.delete(`/assignments/${a._id}`);
    toast.success('Assignment deleted.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">
            Assignments & Grading
          </h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Create practical assignments, review student work, and publish grades & feedback.
          </p>
        </div>
        <Button
          onClick={() => {
            setForm((f) => ({ ...f, cohortId: f.cohortId || cohorts[0]?._id || '' }));
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Create Assignment
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={assignments}
        emptyTitle="No assignments created yet"
        columns={[
          {
            key: 'title',
            header: 'Assignment',
            render: (a) => (
              <div>
                <p className="font-semibold text-[#18246A]">{a.title}</p>
                <p className="text-xs text-[#6B7299]">{a.cohort?.name}</p>
              </div>
            ),
          },
          { key: 'dueDate', header: 'Deadline', render: (a) => formatDateTime(a.dueDate) },
          {
            key: 'stats',
            header: 'Submissions',
            render: (a) => (
              <span className="text-xs font-semibold text-[#18246A]">
                {a.submissionStats?.totalSubmissions || 0} submitted ({a.submissionStats?.gradedCount || 0} graded)
              </span>
            ),
          },
          { key: 'maxScore', header: 'Max Score', render: (a) => `${a.maxScore} pts` },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (a) => (
              <div className="inline-flex items-center gap-1.5">
                <Button size="xs" variant="secondary" onClick={() => openSubmissions(a)}>
                  <Eye className="h-3.5 w-3.5" /> Submissions
                </Button>
                <Button size="xs" variant="ghost" onClick={() => handleDelete(a)}>
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      {/* Create Assignment Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Assignment">
        <form onSubmit={handleCreate} className="space-y-4">
          <InputField
            label="Title"
            required
            placeholder="Build REST API with Express & MongoDB"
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
            <InputField
              label="Submission Deadline"
              type="datetime-local"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Maximum Score"
              type="number"
              min={1}
              value={form.maxScore}
              onChange={(e) => setForm({ ...form, maxScore: e.target.value })}
            />
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-[#3B4266]">
                <input
                  type="checkbox"
                  checked={form.allowResubmission}
                  onChange={(e) => setForm({ ...form, allowResubmission: e.target.checked })}
                  className="h-4 w-4 rounded text-[#2B44CC]"
                />
                Allow student resubmission
              </label>
            </div>
          </div>
          <TextareaField
            label="Instructions"
            required
            rows={4}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          />
          <div>
            <label className="solven-label">Supporting Resource File (Optional)</label>
            <input type="file" onChange={(e) => setAttachment(e.target.files?.[0] || null)} className="solven-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish Assignment</Button>
          </div>
        </form>
      </Modal>

      {/* Submissions Review Modal */}
      <Modal
        open={Boolean(reviewAssignment)}
        onClose={() => setReviewAssignment(null)}
        title={`Submissions — ${reviewAssignment?.title || ''}`}
        size="xl"
      >
        {submissions.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6B7299]">No submissions received yet.</p>
        ) : (
          <div className="divide-y divide-[#E1E5FA]">
            {submissions.map((s) => {
              const meta = ASSIGNMENT_STATUS_META[s.status] || { label: s.status, tone: 'slate' };
              return (
                <div key={s._id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-[#18246A]">{s.student?.fullName}</p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      {s.status === 'graded' && (
                        <span className="text-xs font-bold text-[#2B44CC]">
                          {s.grade} / {s.maxScore}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B7299]">Submitted {formatDateTime(s.submittedAt)}</p>
                    {s.externalLink && (
                      <a href={s.externalLink} target="_blank" rel="noreferrer" className="block text-xs font-semibold text-[#2B44CC] underline">
                        {s.externalLink}
                      </a>
                    )}
                    {s.fileUrl && (
                      <a href={s.fileUrl} target="_blank" rel="noreferrer" className="block text-xs font-semibold text-[#2B44CC] underline">
                        Download: {s.fileName || 'Attached File'}
                      </a>
                    )}
                    {s.studentNotes && <p className="text-xs text-[#3B4266]">Note: {s.studentNotes}</p>}
                    {s.feedback && <p className="text-xs italic text-[#6B7299]">Feedback: {s.feedback}</p>}
                  </div>
                  <Button
                    size="xs"
                    onClick={() => {
                      setGradingSub(s);
                      setGradeForm({ grade: s.grade ?? '', feedback: s.feedback || '' });
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {s.status === 'graded' ? 'Update Grade' : 'Grade'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Grade Submission Modal */}
      <Modal
        open={Boolean(gradingSub)}
        onClose={() => setGradingSub(null)}
        title={`Grade Submission — ${gradingSub?.student?.fullName || ''}`}
        size="sm"
      >
        <form onSubmit={handleGrade} className="space-y-4">
          <InputField
            label={`Score (out of ${reviewAssignment?.maxScore || 100})`}
            type="number"
            min={0}
            max={reviewAssignment?.maxScore || 100}
            required
            value={gradeForm.grade}
            onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
          />
          <TextareaField
            label="Instructor Feedback"
            rows={4}
            placeholder="Share constructive architectural and code quality feedback..."
            value={gradeForm.feedback}
            onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setGradingSub(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Grade</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
