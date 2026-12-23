const { z } = require('zod');

const contactSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(140),
  email: z.string().email('Valid email is required'),
  phone: z.string().max(40).optional().default(''),
  subject: z.string().min(3, 'Subject is required').max(200),
  message: z.string().min(10, 'Message must be at least 10 characters').max(3000),
});

const applicationSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(140),
  phone: z.string().min(7, 'Phone number is required').max(40),
  avatarUrl: z.string().url().optional().or(z.literal('')).default(''),
  programmeId: z.string().min(1, 'Programme selection is required'),
  cohortId: z.string().min(1, 'Cohort selection is required'),
  paymentPlan: z.enum(['full', 'deposit', 'instalment']).optional().default('full'),
  motivation: z.string().max(1500).optional().default(''),
});

const paymentInitSchema = z.object({
  applicationId: z.string().min(1, 'Application ID is required'),
  paymentType: z.enum(['full', 'deposit', 'instalment']).optional().default('full'),
  callbackUrl: z.string().url().optional(),
});

const classSessionSchema = z.object({
  title: z.string().min(3, 'Class title is required').max(200),
  description: z.string().max(2000).optional().default(''),
  cohortId: z.string().min(1, 'Cohort is required'),
  moduleId: z.string().nullable().optional(),
  scheduledDate: z.string().min(4, 'Date is required'),
  startTime: z.string().min(2, 'Start time is required'),
  durationMinutes: z.coerce.number().min(15).max(480).default(90),
  meetLink: z.string().url('Valid Google Meet URL is required').optional().or(z.literal('')).default(''),
  autoGenerateMeet: z.boolean().optional().default(false),
});

const attendanceMarkSchema = z.object({
  classSessionId: z.string().min(1, 'Class session ID is required'),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(['present', 'absent', 'late', 'excused']),
        remarks: z.string().max(400).optional().default(''),
      })
    )
    .min(1, 'At least one attendance record is required'),
});

const announcementSchema = z.object({
  title: z.string().min(3, 'Title is required').max(200),
  body: z.string().min(5, 'Message body is required').max(5000),
  scope: z.enum(['academy', 'cohort']).optional().default('academy'),
  cohortId: z.string().nullable().optional(),
  priority: z.enum(['normal', 'important', 'urgent']).optional().default('normal'),
  pinned: z.boolean().optional().default(false),
});

module.exports = {
  contactSchema,
  applicationSchema,
  paymentInitSchema,
  classSessionSchema,
  attendanceMarkSchema,
  announcementSchema,
};
