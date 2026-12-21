# SOLVENN Database Architecture (MongoDB + Mongoose)

All 18 core models (plus `ContactInquiry`) reside in `backend/models/` with Mongoose schema validation, automatic `createdAt`/`updatedAt` timestamps, referential ObjectIds, and compound indexes.

## Collections & Key Relationships

1. **`users` (`User`)**
   - Unique indexes: `firebaseUid`, `email`.
   - Stores authoritative `role` (`super_admin`, `admin`, `instructor`, `student`), `permissions[]`, and `status`.
2. **`programmes` (`Programme`)**
   - Unique index: `slug`.
   - Configurable `fee`, `currency`, `durationWeeks`, `durationLabel`, and `paymentOptions` (`allowFullPayment`, `allowDeposit`, `depositAmount`, `allowInstalments`, `instalmentCount`).
3. **`learningmodules` (`LearningModule`)**
   - References `programme`; indexed by `(programme, order)`.
   - Stores ordered modules, summaries, learning objectives, and lessons.
4. **`cohorts` (`Cohort`)**
   - Unique index: `code`. References `programme` and `instructors[]` (`User`).
   - Tracks `capacity`, `enrolledCount`, `feeOverride`, `depositOverride`, dates, and `status`.
5. **`applications` (`Application`)**
   - Unique index: `referenceCode` and compound unique `(applicantUser, cohort)`.
   - Keeps `paymentStatus` (`unpaid` | `partial` | `paid`) strictly separate from admission `status` (`pending_payment` | `payment_confirmed` | `under_review` | `approved` | `rejected`).
6. **`enrollments` (`Enrollment`)**
   - Compound unique index `(student, cohort)` preventing duplicate cohort enrolments.
   - Created exclusively upon administrative admission approval. Tracks `completedModules[]`, `completedLessons[]`, and `progressPercentage`.
7. **`payments` (`Payment`)**
   - Unique indexes: `reference`, sparse `receiptNumber`.
   - References `user`, `application`, `programme`, `cohort`. Stores `paymentType` (`full` | `deposit` | `instalment`), `verifiedServerSide`, and Paystack transaction metadata.
8. **`instructorprofiles` (`InstructorProfile`)**
   - Unique index: `user`. Controls public visibility via `published`.
9. **`classsessions` (`ClassSession`)**
   - Indexed by `(cohort, scheduledDate)`. Stores Google Meet link plus future-ready `calendarProvider` (`manual` | `google_calendar`) and `calendarEventId`.
10. **`learningmaterials` (`LearningMaterial`)**
    - Scoped to `cohort`, `programme`, optional `module`. Stores Cloudinary `fileUrl` / `cloudinaryPublicId` or `externalUrl`.
11. **`assignments` (`Assignment`)**
    - Scoped to `cohort` & `instructor`. Stores instructions, deadline, `maxScore`, `allowResubmission`, and supporting attachments.
12. **`submissions` (`Submission`)**
    - Compound unique index `(assignment, student)`. Tracks `status` (`not_started` | `submitted` | `late` | `under_review` | `graded`), grade, feedback, attempt count.
13. **`attendances` (`Attendance`)**
    - Compound unique index `(classSession, student)` strictly preventing duplicate attendance records per session.
14. **`announcements` (`Announcement`)**
    - Scoped as `academy` or `cohort`, with priority & pin support.
15. **`notifications` (`Notification`)**
    - Indexed by `(recipient, read, createdAt)` for fast in-app notification centre queries.
16. **`certificates` (`Certificate`)**
    - Unique indexes: `certificateId` and `(student, enrollment)`. Stores snapshot metrics, verification URL, and active/revoked status.
17. **`auditlogs` (`AuditLog`)**
    - Immutable record of administrative, payment, admission, and security actions.
18. **`settings` (`Setting`)**
    - Singleton (`key: "platform"`) storing academy branding, registration/payment/email config, certificate eligibility thresholds, verified testimonials, and FAQs.
