# SOLVENN REST API Documentation

**Base URL:** `http://localhost:5000/api` (or `https://<render-service>.onrender.com/api`)  
**Authentication:** `Authorization: Bearer <Firebase_ID_Token>`  
**Standard Response Format:**
```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "meta": {}
}
```

---

## 1. Public (`/api/public`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/public/home` | Public | Published programmes + modules, open cohorts, published instructors, published testimonials, FAQs, branding |
| `GET` | `/public/programmes/:slug` | Public | Single published programme with 12+ modules and upcoming cohorts |
| `GET` | `/public/cohorts` | Public | Open cohorts with effective fees and remaining slots |
| `POST` | `/public/contact` | Public | Submit contact inquiry (persisted to MongoDB + emails admissions via Resend) |

## 2. Authentication & Profile (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/sync` | Firebase Token | Sync Firebase account to MongoDB (always assigns `student` role for new users; never trusts frontend role) |
| `GET` | `/auth/me` | Authenticated | Authoritative user profile, role, permissions, applications, enrollments, unread notifications |
| `PATCH` | `/auth/profile` | Authenticated | Update own name, phone, preferences (role/permissions/status stripped) |
| `POST` | `/auth/avatar` | Authenticated | Upload profile avatar to Cloudinary (`multipart/form-data`, field `avatar`) |

## 3. Users & Administrators (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users/students` | `manage_students` | Search, filter (programme, cohort, status), paginate students |
| `GET` | `/users/students/:id` | `manage_students` | Student profile, enrollments, payments, attendance summary |
| `PATCH` | `/users/:id/status` | `manage_students` | Suspend or reactivate student/instructor accounts |
| `GET` | `/users/administrators` | **Super Admin Only** | List administrators & Super Admins |
| `POST` | `/users/administrators` | **Super Admin Only** | Create administrator with granular permissions |
| `PATCH` | `/users/administrators/:id` | **Super Admin Only** | Update administrator permissions or deactivate account |

## 4. Programmes & Curricula (`/api/programmes`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/programmes` | Public / Auth | List programmes with curriculum modules and cohort counts |
| `GET` | `/programmes/:id` | Public / Auth | Programme detail + modules |
| `POST` | `/programmes` | `manage_programmes` | Create programme with configurable fee, duration, deposit/instalment rules |
| `PATCH` | `/programmes/:id` | `manage_programmes` | Update programme details, pricing, publish toggle |
| `DELETE` | `/programmes/:id` | `manage_programmes` | Delete programme (blocked if cohorts exist) |
| `POST` | `/programmes/:id/modules` | `manage_programmes` | Add learning module |
| `PATCH` | `/programmes/:id/modules/:moduleId` | `manage_programmes` | Update learning module |
| `DELETE` | `/programmes/:id/modules/:moduleId` | `manage_programmes` | Delete learning module |

## 5. Cohorts (`/api/cohorts`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/cohorts` | Admin / Instructor | List cohorts (Instructors automatically scoped to assigned cohorts only) |
| `GET` | `/cohorts/:id` | Admin / Instructor | Cohort details + enrolled student roster |
| `POST` | `/cohorts` | `manage_cohorts` | Create cohort & assign instructors |
| `PATCH` | `/cohorts/:id` | `manage_cohorts` | Update cohort dates, capacity, instructors, status |
| `DELETE` | `/cohorts/:id` | `manage_cohorts` | Delete empty cohort |

## 6. Applications & Admissions (`/api/applications`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/applications` | Authenticated | Submit application (enforces capacity, deadline, prevents duplicate cohort application) |
| `GET` | `/applications/me` | Authenticated | View own applications & status |
| `GET` | `/applications` | `manage_applications` | Filter & search all applications |
| `POST` | `/applications/:id/notes` | `manage_applications` | Add internal admissions note |
| `PATCH` | `/applications/:id/under-review` | `manage_applications` | Move application to `under_review` |
| `POST` | `/applications/:id/approve` | `manage_applications` | Approve admission → creates `Enrollment`, unlocks Student Portal, sends Resend email |
| `POST` | `/applications/:id/reject` | `manage_applications` | Reject application with reason & sends Resend email |

## 7. Payments — Paystack (`/api/payments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/payments/webhook` | Paystack HMAC-SHA512 | Server-to-server webhook (`x-paystack-signature` verified on raw body; idempotent) |
| `POST` | `/payments/initialize` | Authenticated | Initializes Paystack transaction using backend-computed full/deposit/instalment fee |
| `GET` | `/payments/verify/:reference` | Owner / Admin | Verifies transaction server-side with Paystack (never auto-approves admission) |
| `GET` | `/payments/me` | Authenticated | Student's payment history |
| `GET` | `/payments` | `manage_payments` | All transactions + revenue summary |
| `GET` | `/payments/:id/receipt` | Owner / Admin | Payment receipt details |
| `GET` | `/payments/export/csv` | `manage_payments` | Export payment ledger as CSV |

## 8. Learning Management (`/api/enrollments`, `/classes`, `/materials`, `/assignments`, `/submissions`, `/attendance`)
- `GET /enrollments/me`, `GET /enrollments/me/overview`, `PATCH /enrollments/:id/progress` (Approved Students)
- `GET/POST/PATCH/DELETE /classes` — Google Meet class scheduling (Instructors restricted to assigned cohorts; Students to enrolled cohorts)
- `GET/POST/DELETE /materials` — Cloudinary file uploads (up to 25MB) & external links
- `GET/POST/PATCH/DELETE /assignments` — Cohort assignments with attachments & resubmission policy
- `POST /submissions` (Student file/link), `GET /submissions/assignment/:assignmentId`, `PATCH /submissions/:id/grade` (Instructor grading + Resend email)
- `GET /attendance/me`, `GET /attendance/session/:sessionId`, `POST /attendance/mark` (duplicate-safe upsert per `(classSession, student)`)

## 9. Communication, Certificates, Reports & Settings
- `/api/announcements` — Academy-wide & cohort announcements with fan-out notifications & emails
- `/api/notifications` — List user notifications, `PATCH /:id/read`, `PATCH /read-all`
- `/api/certificates` — `GET /verify/:certificateId` (Public), `GET /download/:certificateId` (PDF stream), `GET /eligible`, `POST /issue`, `PATCH /:id/revoke`
- `/api/reports` — `GET /overview`, `GET /detailed`, `GET /export/:type` (`enrollments` | `attendance`)
- `/api/settings` — Platform config, testimonials CRUD, FAQs CRUD, audit logs (`Super Admin Only`)
