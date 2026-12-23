import { useEffect, useState } from 'react';
import { Save, Plus, Trash2, CheckCircle2, AlertCircle, Send, Mail, Shield, Eye, EyeOff } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormControls';
import { LoadingSpinner } from '../../components/common/States';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDateTime } from '../../utils/formatters';

export default function SettingsManager() {
  const [settings, setSettings] = useState(null);
  const [integrations, setIntegrations] = useState({});
  const [inquiries, setInquiries] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newTestimonial, setNewTestimonial] = useState({ authorName: '', authorRole: '', programmeTitle: '', quote: '', published: true });
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'General' });
  const [testEmail, setTestEmail] = useState({ to: '', template: 'approved' });
  const [sendingTest, setSendingTest] = useState(false);
  const [testingPaystack, setTestingPaystack] = useState(false);
  const toast = useToast();

  const handleTestPaystack = async () => {
    try {
      setTestingPaystack(true);
      const res = await api.post('/settings/test-paystack');
      toast.success(res.data.message || 'Paystack API connection verified.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setTestingPaystack(false);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    try {
      setSendingTest(true);
      const res = await api.post('/settings/test-email', testEmail);
      toast.success(res.data.message || 'Test email dispatched via Resend.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSendingTest(false);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [res, inqRes, logRes] = await Promise.all([
        api.get('/settings'),
        api.get('/settings/inquiries').catch(() => ({ data: { data: [] } })),
        api.get('/settings/audit-logs').catch(() => ({ data: { data: [] } })),
      ]);
      setSettings(res.data.data);
      setIntegrations(res.data.meta?.integrations || {});
      setInquiries(inqRes.data?.data || []);
      setAuditLogs(logRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.patch('/settings', {
        branding: settings.branding,
        registration: settings.registration,
        payment: settings.payment,
        email: settings.email,
        certificateEligibility: settings.certificateEligibility,
      });
      toast.success('Platform settings saved.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddTestimonial = async (e) => {
    e.preventDefault();
    try {
      await api.post('/settings/testimonials', newTestimonial);
      toast.success('Verified testimonial added.');
      setNewTestimonial({ authorName: '', authorRole: '', programmeTitle: '', quote: '', published: true });
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleToggleTestimonial = async (t) => {
    try {
      await api.patch(`/settings/testimonials/${t._id}`, { published: !t.published });
      toast.success(t.published ? 'Testimonial unpublished.' : 'Testimonial published to homepage.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDeleteTestimonial = async (id) => {
    await api.delete(`/settings/testimonials/${id}`);
    toast.info('Testimonial deleted.');
    load();
  };

  const handleAddFaq = async (e) => {
    e.preventDefault();
    try {
      await api.post('/settings/faqs', newFaq);
      toast.success('FAQ added.');
      setNewFaq({ question: '', answer: '', category: 'General' });
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDeleteFaq = async (id) => {
    await api.delete(`/settings/faqs/${id}`);
    toast.info('FAQ deleted.');
    load();
  };

  if (loading || !settings) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Platform Settings</h1>
        <p className="mt-1 text-sm text-[#6B7299]">
          Configure branding, admissions rules, Paystack/email preferences, certificate thresholds, testimonials, and FAQs.
        </p>
      </div>

      {/* Integration Health Status */}
      <div className="solven-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-[#18246A]">External Integration Status</h2>
            <p className="mt-0.5 text-xs text-[#6B7299]">
              Live server configuration status across authentication, payments, email, storage, and calendar.
            </p>
          </div>
          {integrations.paystack && (
            <Button size="xs" variant="secondary" loading={testingPaystack} onClick={handleTestPaystack}>
              Verify Paystack Key
            </Button>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { key: 'firebase', label: 'Google Sign-In', sub: 'Firebase Auth' },
            { key: 'paystack', label: 'Paystack', sub: 'Tuition Payments' },
            { key: 'resend', label: 'Resend Email', sub: 'Lifecycle Emails' },
            { key: 'cloudinary', label: 'Cloudinary Storage', sub: 'Materials & Uploads' },
            { key: 'googleCalendar', label: 'Google Calendar', sub: 'Auto Google Meet' },
            { key: 'webPush', label: 'Web Push Alerts', sub: 'Lock-Screen PWA' },
          ].map((item) => {
            const ok = Boolean(integrations[item.key]);
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs ${
                  ok
                    ? 'border-[#2B44CC]/20 bg-[#ECEFFF]/45'
                    : 'border-amber-200 bg-amber-50/50'
                }`}
              >
                <div>
                  <p className="font-bold text-[#18246A]">{item.label}</p>
                  <p className="text-[11px] text-[#6B7299]">{ok ? 'Connected' : item.sub}</p>
                </div>
                {ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2B44CC]" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Resend Template Tester */}
      <div className="solven-card p-6">
        <h2 className="font-heading text-base font-bold text-[#18246A]">Resend Email Templates — Live Test</h2>
        <p className="mt-1 text-xs text-[#6B7299]">
          Preview and send any branded SOLVENN lifecycle email template directly through your Resend API key.
        </p>
        <form onSubmit={handleSendTestEmail} className="mt-4 grid gap-3 sm:grid-cols-12 items-end">
          <InputField
            className="sm:col-span-5"
            label="Recipient Email"
            type="email"
            required
            placeholder="you@example.com"
            value={testEmail.to}
            onChange={(e) => setTestEmail({ ...testEmail, to: e.target.value })}
          />
          <SelectField
            className="sm:col-span-4"
            label="SOLVENN Email Template"
            value={testEmail.template}
            onChange={(e) => setTestEmail({ ...testEmail, template: e.target.value })}
          >
            <option value="approved">Admission Approved</option>
            <option value="registration">Application Received</option>
            <option value="payment">Payment Receipt</option>
            <option value="class">Live Google Meet Class</option>
            <option value="graded">Assignment Graded</option>
            <option value="certificate">Certificate Issued</option>
          </SelectField>
          <div className="sm:col-span-3">
            <Button type="submit" loading={sendingTest} className="w-full">
              <Send className="h-4 w-4" /> Send Test
            </Button>
          </div>
        </form>
      </div>

      {/* Core Config Form */}
      <form onSubmit={handleSave} className="solven-card space-y-6 p-6">
        <h2 className="font-heading text-base font-bold text-[#18246A]">Academy Configuration</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Academy Name"
            value={settings.branding?.academyName || ''}
            onChange={(e) => setSettings({ ...settings, branding: { ...settings.branding, academyName: e.target.value } })}
          />
          <InputField
            label="Support Email"
            value={settings.branding?.supportEmail || ''}
            onChange={(e) => setSettings({ ...settings, branding: { ...settings.branding, supportEmail: e.target.value } })}
          />
          <InputField
            label="Default Currency"
            value={settings.payment?.defaultCurrency || 'NGN'}
            onChange={(e) => setSettings({ ...settings, payment: { ...settings.payment, defaultCurrency: e.target.value } })}
          />
          <InputField
            label="Min Certificate Attendance (%)"
            type="number"
            min={0}
            max={100}
            value={settings.certificateEligibility?.minAttendancePercentage ?? 70}
            onChange={(e) =>
              setSettings({
                ...settings,
                certificateEligibility: {
                  ...settings.certificateEligibility,
                  minAttendancePercentage: Number(e.target.value),
                },
              })
            }
          />
          <InputField
            label="Min Certificate Curriculum Progress (%)"
            type="number"
            min={0}
            max={100}
            value={settings.certificateEligibility?.minProgressPercentage ?? 80}
            onChange={(e) =>
              setSettings({
                ...settings,
                certificateEligibility: {
                  ...settings.certificateEligibility,
                  minProgressPercentage: Number(e.target.value),
                },
              })
            }
          />
          <InputField
            label="Min Certificate Average Grade (%)"
            type="number"
            min={0}
            max={100}
            value={settings.certificateEligibility?.minAverageGrade ?? 60}
            onChange={(e) =>
              setSettings({
                ...settings,
                certificateEligibility: {
                  ...settings.certificateEligibility,
                  minAverageGrade: Number(e.target.value),
                },
              })
            }
          />
        </div>
        <TextareaField
          label="Checkout Payment Instructions"
          rows={2}
          value={settings.payment?.paymentInstructions || ''}
          onChange={(e) => setSettings({ ...settings, payment: { ...settings.payment, paymentInstructions: e.target.value } })}
        />
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" /> Save Configuration
        </Button>
      </form>

      {/* Testimonials Manager */}
      <div className="solven-card p-6">
        <h2 className="font-heading text-base font-bold text-[#18246A]">Verified Student Testimonials</h2>
        <p className="mt-1 text-xs text-[#6B7299]">
          Only genuine, approved testimonials added here are shown on the public homepage.
        </p>

        <form onSubmit={handleAddTestimonial} className="mt-4 grid gap-3 rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] p-4 sm:grid-cols-2">
          <InputField label="Graduate / Student Name" required value={newTestimonial.authorName} onChange={(e) => setNewTestimonial({ ...newTestimonial, authorName: e.target.value })} />
          <InputField label="Role / Programme" placeholder="Frontend Cohort 01 Graduate" value={newTestimonial.authorRole} onChange={(e) => setNewTestimonial({ ...newTestimonial, authorRole: e.target.value })} />
          <TextareaField className="sm:col-span-2" label="Verified Quote" required rows={2} value={newTestimonial.quote} onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm"><Plus className="h-4 w-4" /> Add Testimonial</Button>
          </div>
        </form>

        <div className="mt-4 space-y-2.5">
          {(settings.testimonials || []).map((t) => (
            <div key={t._id} className="flex items-start justify-between gap-3 rounded-lg border border-[#E1E5FA] p-4 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#18246A]">{t.authorName}</span>
                  <Badge tone={t.published ? 'emerald' : 'slate'}>{t.published ? 'Published' : 'Draft'}</Badge>
                </div>
                <p className="mt-1 text-xs text-[#3B4266]">"{t.quote}"</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => handleToggleTestimonial(t)}
                  title={t.published ? 'Unpublish' : 'Publish'}
                >
                  {t.published ? (
                    <EyeOff className="h-3.5 w-3.5 text-[#6B7299]" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-[#2B44CC]" />
                  )}
                </Button>
                <Button size="xs" variant="ghost" onClick={() => handleDeleteTestimonial(t._id)}>
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQs Manager */}
      <div className="solven-card p-6">
        <h2 className="font-heading text-base font-bold text-[#18246A]">Public FAQs</h2>
        <form onSubmit={handleAddFaq} className="mt-4 grid gap-3 rounded-lg border border-[#E1E5FA] bg-[#F6F7FF] p-4">
          <InputField label="Question" required value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} />
          <TextareaField label="Answer" required rows={2} value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} />
          <div className="flex justify-end">
            <Button type="submit" size="sm"><Plus className="h-4 w-4" /> Add FAQ</Button>
          </div>
        </form>
        <div className="mt-4 space-y-2.5">
          {(settings.faqs || []).map((f) => (
            <div key={f._id} className="flex items-start justify-between gap-3 rounded-lg border border-[#E1E5FA] p-4 text-sm">
              <div>
                <p className="font-bold text-[#18246A]">{f.question}</p>
                <p className="mt-1 text-xs text-[#6B7299]">{f.answer}</p>
              </div>
              <Button size="xs" variant="ghost" onClick={() => handleDeleteFaq(f._id)}>
                <Trash2 className="h-3.5 w-3.5 text-red-600" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Contact Form Inquiries */}
      <div className="solven-card p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#18246A]">
              <Mail className="h-4 w-4 text-[#2B44CC]" /> Website Contact Inquiries
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7299]">
              Messages submitted by prospective students and visitors from the public Contact page.
            </p>
          </div>
          <Badge tone="blue">{inquiries.length} total</Badge>
        </div>
        {inquiries.length === 0 ? (
          <p className="mt-4 text-xs text-[#6B7299]">No contact inquiries received yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {inquiries.slice(0, 15).map((inq) => (
              <div key={inq._id} className="rounded-xl border border-[#E1E5FA] bg-[#F6F7FF]/60 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#18246A]">{inq.subject}</p>
                    <p className="text-xs text-[#6B7299]">
                      {inq.fullName} • {inq.email}
                      {inq.phone ? ` • ${inq.phone}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#6B7299]">{formatDateTime(inq.createdAt)}</span>
                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.subject}`)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#2B44CC] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2238B0]"
                    >
                      Reply
                    </a>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#3B4266]">{inq.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Security & Admin Audit Logs */}
      <div className="solven-card p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#18246A]">
              <Shield className="h-4 w-4 text-[#2B44CC]" /> Recent Security & Admin Audit Logs
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7299]">
              Immutable record of administrative admissions, payments, cohort, and configuration actions.
            </p>
          </div>
          <Badge tone="slate">Latest {Math.min(auditLogs.length, 20)}</Badge>
        </div>
        {auditLogs.length === 0 ? (
          <p className="mt-4 text-xs text-[#6B7299]">No audit events logged yet.</p>
        ) : (
          <div className="mt-4 max-h-80 divide-y divide-[#E1E5FA] overflow-y-auto rounded-xl border border-[#E1E5FA]">
            {auditLogs.slice(0, 20).map((log) => (
              <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] font-bold text-[#2B44CC]">{log.action}</span>
                  <span className="mx-1.5 text-slate-300">•</span>
                  <span className="text-[#18246A]">{log.summary}</span>
                </div>
                <span className="shrink-0 text-[11px] text-[#6B7299]">{formatDateTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
