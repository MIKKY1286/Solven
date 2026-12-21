import { useEffect, useState } from 'react';
import { ClipboardList, Upload, ExternalLink, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/modals/Modal';
import { InputField, TextareaField } from '../../components/forms/FormControls';
import { LoadingSpinner, EmptyState } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { ASSIGNMENT_STATUS_META } from '../../constants';
import { formatDateTime, extractApiError } from '../../utils/formatters';

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeAssign, setActiveAssign] = useState(null);
  const [externalLink, setExternalLink] = useState('');
  const [studentNotes, setStudentNotes] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/assignments');
      setAssignments(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openSubmitModal = (a) => {
    setActiveAssign(a);
    setExternalLink(a.mySubmission?.externalLink || '');
    setStudentNotes(a.mySubmission?.studentNotes || '');
    setFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeAssign) return;
    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append('assignmentId', activeAssign._id);
      if (externalLink.trim()) fd.append('externalLink', externalLink.trim());
      if (studentNotes.trim()) fd.append('studentNotes', studentNotes.trim());
      if (file) fd.append('file', file);

      await api.post('/submissions', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Assignment submitted successfully!');
      setActiveAssign(null);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Assignments</h1>
        <p className="mt-1 text-sm text-[#6B7299]">
          Complete practical coursework, submit links or files, and review instructor feedback.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments published yet"
          description="Practical assignments from your instructors will appear here."
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const st = ASSIGNMENT_STATUS_META[a.submissionStatus] || { label: a.submissionStatus, tone: 'slate' };
            const sub = a.mySubmission;
            const canSubmit = !sub || a.allowResubmission;

            return (
              <div key={a._id} className="solven-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <span className="text-xs font-medium text-[#6B7299]">
                        Due {formatDateTime(a.dueDate)} • Max {a.maxScore} pts
                      </span>
                    </div>
                    <h3 className="mt-2 font-heading text-lg font-bold text-[#18246A]">{a.title}</h3>
                    <p className="mt-1.5 whitespace-pre-line text-sm text-[#3B4266]">{a.instructions}</p>

                    {a.attachments?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {a.attachments.map((att) => (
                          <a
                            key={att.fileUrl}
                            href={att.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-[#E1E5FA] bg-[#F6F7FF] px-2.5 py-1 text-xs font-semibold text-[#2B44CC] hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" /> {att.fileName}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {canSubmit && (
                    <Button onClick={() => openSubmitModal(a)}>
                      <Upload className="h-4 w-4" />
                      {sub ? 'Resubmit Work' : 'Submit Assignment'}
                    </Button>
                  )}
                </div>

                {sub && (
                  <div className="mt-5 rounded-xl border border-[#E1E5FA] bg-[#F6F7FF] p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6B7299]">
                        Submitted {formatDateTime(sub.submittedAt)}
                      </span>
                      {sub.status === 'graded' && (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ECEFFF] px-2.5 py-1 text-xs font-bold text-[#2B44CC]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Grade: {sub.grade} / {sub.maxScore}
                        </span>
                      )}
                    </div>
                    {sub.externalLink && (
                      <p className="mt-2 text-xs">
                        Link:{' '}
                        <a href={sub.externalLink} target="_blank" rel="noreferrer" className="font-semibold text-[#2B44CC] underline">
                          {sub.externalLink}
                        </a>
                      </p>
                    )}
                    {sub.feedback && (
                      <div className="mt-3 border-t border-[#E1E5FA] pt-3">
                        <p className="text-xs font-bold uppercase text-[#6B7299]">Instructor Feedback</p>
                        <p className="mt-1 text-sm text-[#18246A]">{sub.feedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(activeAssign)}
        onClose={() => setActiveAssign(null)}
        title={`Submit: ${activeAssign?.title || ''}`}
        subtitle="Upload your project file or submit a live repository / deployment URL."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <InputField
            label="Project / GitHub / Live URL"
            type="url"
            placeholder="https://github.com/username/project"
            value={externalLink}
            onChange={(e) => setExternalLink(e.target.value)}
          />
          <div>
            <label className="solven-label">Attach File (Optional — PDF, ZIP, Code, Image)</label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="solven-input"
            />
          </div>
          <TextareaField
            label="Notes for Instructor"
            rows={3}
            placeholder="Describe what you built or any setup instructions..."
            value={studentNotes}
            onChange={(e) => setStudentNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setActiveAssign(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit Work
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
