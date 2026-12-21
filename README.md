# SOLVENN — Technology Academy & Learning Management Platform

**Tagline:** *Learn. Build. Become.*  
**Initial Programmes:** Frontend Development & Backend Development

SOLVENN is a full-stack technology education ecosystem built to manage the complete lifecycle of an online coding academy—from public programme discovery and multi-step student admission with Paystack payments, to live Google Meet classes, Cloudinary-hosted learning materials, graded assignments, attendance tracking, role-based administration, and publicly verifiable PDF certificates.

---

## Architecture Overview

```
SOLVENN/
├── frontend/          # React 18 + Vite + Tailwind CSS + Framer Motion + AOS + Recharts
├── backend/           # Node.js + Express.js + MongoDB/Mongoose + Firebase Admin + Paystack + Resend + Cloudinary
├── documentation/     # API.md, DATABASE.md, ENVIRONMENT.md, DEPLOYMENT.md
├── package.json       # Convenience root scripts
└── README.md
```

### Core Portals
1. **Public Website** — 13 public pages (Home, About, Programmes, Frontend Development, Backend Development, Curriculum, Instructors, FAQs, Contact, 6-Step Registration, Login, Privacy Policy, Terms & Conditions) + Public Certificate Verification (`/verify`).
2. **Student Portal (`/student`)** — Admission-gated status screen for pending applicants; full learning workspace once approved (Overview, My Programme with live module completion, Class Schedule with Google Meet Join CTA, Learning Materials, Assignments & Submissions, Attendance, Announcements, Certificates with PDF download, Profile).
3. **Instructor Portal (`/instructor`)** — Cohort-isolated workspace for Overview, My Classes, Google Meet Class Scheduling, Learning Materials upload, Assignments & Grading, Session Attendance, Cohort Announcements, and Profile.
4. **Administrator Portal (`/admin`)** — Granular permission-gated operations dashboard controlled by the Super Admin.
5. **Super Admin Control Centre (`/super-admin`)** — Full 16-section control centre covering live Recharts analytics, Students, Applications, Programmes & Curricula, Cohorts, Instructors, Administrators & Permissions, Payments & CSV Exports, Classes, Materials, Assignments, Attendance, Announcements, Certificates, Reports, and Platform Settings (including Testimonials & FAQs management).

---

## Quick Start (Local Development)

### 1. Configure Environment Variables
Copy the example environment files and populate your credentials (see [documentation/ENVIRONMENT.md](documentation/ENVIRONMENT.md)):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed Programmes, Curricula & Provision Super Admin
```bash
# Seeds Frontend Development (12 modules), Backend Development (12 modules), initial cohorts, settings & FAQs
npm run seed

# Securely provisions the Super Admin account in Firebase & MongoDB
npm run provision:super-admin
```

### 4. Start Backend & Frontend Dev Servers
Run in two terminals from the root `SOLVENN/` folder:
```bash
# Terminal 1 — Backend Express API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend Vite App (http://localhost:5173)
npm run dev
```

*(You can also run `npm run dev` directly inside `frontend/` or `backend/`.)*

---

## Documentation
- [API Reference](documentation/API.md)
- [Database Schema & Indexes](documentation/DATABASE.md)
- [Environment & Integrations Setup](documentation/ENVIRONMENT.md)
- [Deployment Guide (Vercel, Render, MongoDB Atlas)](documentation/DEPLOYMENT.md)
