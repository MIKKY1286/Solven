const {
  User,
  Application,
  Enrollment,
  Cohort,
  Payment,
  Attendance,
  Submission,
  AuditLog,
} = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES, APPLICATION_STATUSES, PAYMENT_STATUSES } = require('../utils/constants');
const { toCsv } = require('../utils/csv');

exports.getOverviewStats = asyncHandler(async (req, res) => {
  const [
    totalStudents,
    activeStudents,
    pendingApplications,
    totalInstructors,
    activeCohorts,
    revenueAgg,
    pendingPaymentsAgg,
    monthlyRevenue,
    enrolmentsByProgramme,
    recentActivities,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.STUDENT }),
    Enrollment.distinct('student', { status: 'active' }).then((arr) => arr.length),
    Application.countDocuments({
      status: {
        $in: [
          APPLICATION_STATUSES.PENDING_PAYMENT,
          APPLICATION_STATUSES.PAYMENT_CONFIRMED,
          APPLICATION_STATUSES.UNDER_REVIEW,
        ],
      },
    }),
    User.countDocuments({ role: ROLES.INSTRUCTOR, status: 'active' }),
    Cohort.countDocuments({ status: { $in: ['upcoming', 'active'] } }),
    Payment.aggregate([
      { $match: { status: PAYMENT_STATUSES.SUCCESS } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: PAYMENT_STATUSES.PENDING } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: PAYMENT_STATUSES.SUCCESS } },
      {
        $group: {
          _id: {
            year: { $year: { $ifNull: ['$paidAt', '$createdAt'] } },
            month: { $month: { $ifNull: ['$paidAt', '$createdAt'] } },
          },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Enrollment.aggregate([
      {
        $lookup: {
          from: 'programmes',
          localField: 'programme',
          foreignField: '_id',
          as: 'prog',
        },
      },
      { $unwind: '$prog' },
      {
        $group: {
          _id: '$prog.title',
          students: { $sum: 1 },
          avgProgress: { $avg: '$progressPercentage' },
        },
      },
    ]),
    AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const revenueSeries = monthlyRevenue.map((m) => ({
    label: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
    revenue: m.revenue,
    transactions: m.transactions,
  }));

  const programmeBreakdown = enrolmentsByProgramme.map((p) => ({
    programme: p._id,
    students: p.students,
    avgProgress: Math.round(p.avgProgress || 0),
  }));

  return sendSuccess(res, {
    data: {
      kpis: {
        totalStudents,
        activeStudents,
        pendingApplications,
        totalInstructors,
        activeCohorts,
        totalRevenue: revenueAgg[0]?.total || 0,
        successfulPaymentsCount: revenueAgg[0]?.count || 0,
        pendingPaymentsAmount: pendingPaymentsAgg[0]?.total || 0,
        pendingPaymentsCount: pendingPaymentsAgg[0]?.count || 0,
      },
      charts: {
        revenueSeries,
        programmeBreakdown,
      },
      recentActivities,
    },
  });
});

exports.getDetailedReports = asyncHandler(async (req, res) => {
  const [enrolments, revenueByProgramme, cohortPerformance, attendanceByCohort, assignmentPerformance] =
    await Promise.all([
      Enrollment.aggregate([
        {
          $lookup: { from: 'programmes', localField: 'programme', foreignField: '_id', as: 'prog' },
        },
        { $unwind: '$prog' },
        {
          $group: {
            _id: { programme: '$prog.title', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: PAYMENT_STATUSES.SUCCESS } },
        {
          $lookup: { from: 'programmes', localField: 'programme', foreignField: '_id', as: 'prog' },
        },
        { $unwind: '$prog' },
        {
          $group: {
            _id: '$prog.title',
            totalRevenue: { $sum: '$amount' },
            transactions: { $sum: 1 },
          },
        },
      ]),
      Cohort.find()
        .populate('programme', 'title')
        .select('name code status capacity enrolledCount startDate endDate')
        .sort({ startDate: -1 })
        .lean(),
      Attendance.aggregate([
        {
          $lookup: { from: 'cohorts', localField: 'cohort', foreignField: '_id', as: 'coh' },
        },
        { $unwind: '$coh' },
        {
          $group: {
            _id: '$coh.name',
            total: { $sum: 1 },
            present: {
              $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] },
            },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          },
        },
      ]),
      Submission.aggregate([
        { $match: { status: 'graded' } },
        {
          $lookup: { from: 'cohorts', localField: 'cohort', foreignField: '_id', as: 'coh' },
        },
        { $unwind: '$coh' },
        {
          $group: {
            _id: '$coh.name',
            gradedSubmissions: { $sum: 1 },
            avgScorePercent: {
              $avg: { $multiply: [{ $divide: ['$grade', { $ifNull: ['$maxScore', 100] }] }, 100] },
            },
          },
        },
      ]),
    ]);

  return sendSuccess(res, {
    data: {
      enrolments,
      revenueByProgramme: revenueByProgramme.map((r) => ({
        programme: r._id,
        totalRevenue: r.totalRevenue,
        transactions: r.transactions,
      })),
      cohortPerformance: cohortPerformance.map((c) => ({
        name: c.name,
        code: c.code,
        programme: c.programme?.title || '',
        status: c.status,
        capacity: c.capacity,
        enrolledCount: c.enrolledCount,
        fillRate: c.capacity ? Math.round((c.enrolledCount / c.capacity) * 100) : 0,
      })),
      attendanceByCohort: attendanceByCohort.map((a) => ({
        cohort: a._id,
        total: a.total,
        present: a.present,
        absent: a.absent,
        rate: a.total ? Math.round((a.present / a.total) * 100) : 0,
      })),
      assignmentPerformance: assignmentPerformance.map((s) => ({
        cohort: s._id,
        gradedSubmissions: s.gradedSubmissions,
        avgScorePercent: Math.round(s.avgScorePercent || 0),
      })),
    },
  });
});

exports.exportReportCsv = asyncHandler(async (req, res) => {
  const { type = 'enrollments' } = req.params;

  if (type === 'enrollments') {
    const rows = await Enrollment.find()
      .populate('student', 'fullName email phone')
      .populate('programme', 'title')
      .populate('cohort', 'name code')
      .sort({ enrolledAt: -1 })
      .lean();
    const csv = toCsv(rows, [
      { label: 'Student', value: (r) => r.student?.fullName || '' },
      { label: 'Email', value: (r) => r.student?.email || '' },
      { label: 'Programme', value: (r) => r.programme?.title || '' },
      { label: 'Cohort', value: (r) => r.cohort?.name || '' },
      { label: 'Status', key: 'status' },
      { label: 'Progress %', key: 'progressPercentage' },
      { label: 'Enrolled At', value: (r) => new Date(r.enrolledAt).toISOString() },
    ]);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="solvenn-enrollments-report.csv"');
    return res.send(csv);
  }

  const rows = await Attendance.find()
    .populate('student', 'fullName email')
    .populate('cohort', 'name code')
    .populate('classSession', 'title scheduledDate')
    .sort({ markedAt: -1 })
    .lean();
  const csv = toCsv(rows, [
    { label: 'Student', value: (r) => r.student?.fullName || '' },
    { label: 'Cohort', value: (r) => r.cohort?.name || '' },
    { label: 'Class Session', value: (r) => r.classSession?.title || '' },
    { label: 'Status', key: 'status' },
    { label: 'Remarks', key: 'remarks' },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="solvenn-attendance-report.csv"');
  return res.send(csv);
});
