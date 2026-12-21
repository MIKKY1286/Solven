require('dotenv').config();
const { connectDB } = require('../config/db');
const { Programme, LearningModule, Cohort, Setting } = require('../models');

const FRONTEND_MODULES = [
  { order: 1, title: 'Introduction to Web Development', summary: 'How the web works, browsers, developer tooling, and engineering workflows.', objectives: ['Understand HTTP, DNS, and browser rendering', 'Configure VS Code and developer tools'] },
  { order: 2, title: 'HTML Fundamentals', summary: 'Semantic document architecture, accessibility landmarks, and forms.', objectives: ['Author semantic, accessible HTML5', 'Structure multi-section layouts cleanly'] },
  { order: 3, title: 'CSS Fundamentals', summary: 'Selectors, cascade, box model, typography, and modern colour systems.', objectives: ['Master layout fundamentals and styling hierarchy', 'Build maintainable CSS architectures'] },
  { order: 4, title: 'Responsive Web Design', summary: 'Flexbox, CSS Grid, fluid typography, and mobile-first breakpoints.', objectives: ['Design adaptive layouts across mobile, tablet, and desktop', 'Implement Grid and Flexbox systems'] },
  { order: 5, title: 'JavaScript Fundamentals', summary: 'Variables, control flow, functions, arrays, objects, and problem-solving patterns.', objectives: ['Write clean, logical JavaScript programs', 'Debug code systematically'] },
  { order: 6, title: 'DOM Manipulation', summary: 'Querying nodes, event delegation, dynamic rendering, and client state.', objectives: ['Build interactive UI behaviours in vanilla JS', 'Handle user events cleanly'] },
  { order: 7, title: 'Modern JavaScript', summary: 'ES6+ syntax, modules, destructuring, promises, async/await, and fetch.', objectives: ['Consume asynchronous APIs cleanly', 'Structure modular frontend codebases'] },
  { order: 8, title: 'React Development', summary: 'Component architecture, hooks, routing, state management, and performance.', objectives: ['Build scalable single-page applications in React', 'Manage complex component state and side effects'] },
  { order: 9, title: 'Tailwind CSS', summary: 'Utility-first design systems, custom themes, and rapid responsive UI engineering.', objectives: ['Translate design systems into Tailwind tokens', 'Build polished, consistent SaaS interfaces'] },
  { order: 10, title: 'API Integration', summary: 'REST consumption, Axios interceptors, authentication flows, and error handling.', objectives: ['Integrate React apps with production REST APIs', 'Handle loading, caching, and error states'] },
  { order: 11, title: 'Git and GitHub', summary: 'Version control, branching strategies, pull requests, and collaborative workflows.', objectives: ['Manage repositories with Git CLI', 'Collaborate via code reviews and PR workflows'] },
  { order: 12, title: 'Practical Projects', summary: 'End-to-end capstone builds deployed to production with mentor code reviews.', objectives: ['Architect, build, and deploy a portfolio-grade application', 'Present engineering decisions clearly'] },
];

const BACKEND_MODULES = [
  { order: 1, title: 'Introduction to Backend Development', summary: 'Client-server architecture, networks, runtime environments, and backend roles.', objectives: ['Understand backend system boundaries', 'Design request/response lifecycles'] },
  { order: 2, title: 'Programming Fundamentals', summary: 'Data structures, algorithms, modularity, and clean code principles.', objectives: ['Solve backend problems cleanly', 'Structure reusable business logic'] },
  { order: 3, title: 'JavaScript for Backend Development', summary: 'Asynchronous execution, event loop, streams, buffers, and error handling.', objectives: ['Master async/await and event-driven programming', 'Handle server errors gracefully'] },
  { order: 4, title: 'Node.js', summary: 'Node core modules, file systems, environment management, and npm ecosystems.', objectives: ['Build production Node.js services', 'Manage configuration securely'] },
  { order: 5, title: 'Express.js', summary: 'Routing, middleware pipelines, controllers, validation, and modular structure.', objectives: ['Architect clean Express applications', 'Write reusable middleware layers'] },
  { order: 6, title: 'REST API Development', summary: 'Resource design, status codes, pagination, filtering, search, and API contracts.', objectives: ['Design consistent, predictable REST APIs', 'Document API endpoints professionally'] },
  { order: 7, title: 'MongoDB', summary: 'Document data modelling, Mongoose schemas, validation, indexing, and aggregations.', objectives: ['Design scalable NoSQL schemas', 'Write high-performance aggregation pipelines'] },
  { order: 8, title: 'Database Relationships', summary: 'Referencing vs embedding, population, integrity constraints, and transactions.', objectives: ['Model multi-entity domain graphs', 'Prevent duplicate and orphaned records'] },
  { order: 9, title: 'Authentication and Authorization', summary: 'Token verification, Firebase Auth integration, RBAC, and permission models.', objectives: ['Implement secure role-based access control', 'Protect sensitive endpoints server-side'] },
  { order: 10, title: 'API Security', summary: 'Rate limiting, Helmet, CORS, input sanitization, webhook verification, and audit logs.', objectives: ['Harden APIs against common vulnerabilities', 'Verify payment webhooks cryptographically'] },
  { order: 11, title: 'Deployment', summary: 'Cloud hosting, environment provisioning, MongoDB Atlas, logging, and monitoring.', objectives: ['Deploy production APIs to Render and Atlas', 'Manage CI/CD and zero-downtime releases'] },
  { order: 12, title: 'Practical Backend Projects', summary: 'Capstone API engineering with payments, file storage, notifications, and testing.', objectives: ['Deliver a full production-ready backend system', 'Verify endpoints with automated tests'] },
];

const DEFAULT_FAQS = [
  {
    question: 'How are live classes delivered at SOLVENN?',
    answer: 'All live classes are instructor-led and conducted via Google Meet. Once your admission is approved, your Student Portal displays your cohort timetable, upcoming topics, and one-click Join Class buttons.',
    category: 'Learning Experience',
    order: 1,
    published: true,
  },
  {
    question: 'Do I get immediate dashboard access right after paying?',
    answer: 'Payment confirmation and admission approval are handled as two distinct steps to maintain cohort quality. After Paystack confirms your payment, our admissions team reviews your application and approves your seat, unlocking your full Student Portal.',
    category: 'Admissions',
    order: 2,
    published: true,
  },
  {
    question: 'Can I pay my programme tuition in deposits or instalments?',
    answer: 'Yes. SOLVENN supports full payment, initial deposits, and structured instalment plans as configured for each programme and cohort by academy administration.',
    category: 'Payments',
    order: 3,
    published: true,
  },
  {
    question: 'Do I need prior coding experience to enrol?',
    answer: 'Both Frontend Development and Backend Development begin with strong foundational modules before progressing into modern frameworks, databases, security, and production projects.',
    category: 'Programmes',
    order: 4,
    published: true,
  },
  {
    question: 'Will I receive a verifiable certificate upon completion?',
    answer: 'Yes. Graduates who meet the academy attendance, curriculum progress, and grading thresholds receive an official SOLVENN Certificate of Completion with a unique Certificate ID and public verification URL.',
    category: 'Certification',
    order: 5,
    published: true,
  },
];

async function seed() {
  await connectDB();
  console.log('[SOLVENN][Seed] Connected to MongoDB.');

  // 1. Seed Platform Settings (no fabricated student testimonials!)
  let settings = await Setting.findOne({ key: 'platform' });
  if (!settings) {
    settings = await Setting.create({
      key: 'platform',
      testimonials: [],
      faqs: DEFAULT_FAQS,
    });
    console.log('[SOLVENN][Seed] Created platform settings & default FAQs.');
  } else if (!settings.faqs || settings.faqs.length === 0) {
    settings.faqs = DEFAULT_FAQS;
    await settings.save();
  }

  // 2. Seed Frontend Development Programme
  let frontend = await Programme.findOne({ slug: 'frontend-development' });
  if (!frontend) {
    frontend = await Programme.create({
      title: 'Frontend Development',
      slug: 'frontend-development',
      tagline: 'Engineer responsive, accessible, production-grade web interfaces.',
      shortDescription:
        'Learn how to build modern, responsive and interactive websites using industry-standard frontend technologies.',
      description:
        'Our Frontend Development programme trains you from foundational web architecture through modern JavaScript, React, Tailwind CSS, API integration, Git workflows, and deployed capstone projects led by experienced engineers.',
      level: 'Beginner to Intermediate',
      durationWeeks: 16,
      durationLabel: '16 Weeks (4 Months)',
      weeklyCommitment: '10–14 hours / week',
      fee: 250000,
      currency: 'NGN',
      paymentOptions: {
        allowFullPayment: true,
        allowDeposit: true,
        depositAmount: 125000,
        allowInstalments: true,
        instalmentCount: 2,
      },
      technologies: ['HTML5', 'CSS3', 'JavaScript (ES6+)', 'React', 'Tailwind CSS', 'REST APIs', 'Git & GitHub'],
      outcomes: [
        'Build responsive, accessible web applications from scratch',
        'Architect modular single-page applications using React and Tailwind CSS',
        'Integrate authenticated REST APIs with proper state and error handling',
        'Collaborate professionally using Git branching and pull requests',
        'Deploy production-ready portfolio projects to cloud platforms',
      ],
      prerequisites: ['A laptop with reliable internet access', 'Commitment to weekly live classes and project assignments'],
      published: true,
      displayOrder: 1,
    });

    await LearningModule.insertMany(
      FRONTEND_MODULES.map((m) => ({
        programme: frontend._id,
        ...m,
        lessons: [
          { title: `${m.title} — Core Concepts`, durationMinutes: 60 },
          { title: `${m.title} — Guided Lab & Practice`, durationMinutes: 45 },
        ],
      }))
    );
    console.log('[SOLVENN][Seed] Created Frontend Development programme & 12 modules.');
  }

  // 3. Seed Backend Development Programme
  let backend = await Programme.findOne({ slug: 'backend-development' });
  if (!backend) {
    backend = await Programme.create({
      title: 'Backend Development',
      slug: 'backend-development',
      tagline: 'Architect secure server-side systems, APIs, and scalable databases.',
      shortDescription:
        'Learn how to develop server-side applications, APIs, databases and secure application systems.',
      description:
        'Our Backend Development programme prepares you to build robust server-side architectures using Node.js, Express.js, MongoDB, authentication and RBAC security, payment integrations, and cloud deployments.',
      level: 'Beginner to Intermediate',
      durationWeeks: 16,
      durationLabel: '16 Weeks (4 Months)',
      weeklyCommitment: '10–14 hours / week',
      fee: 280000,
      currency: 'NGN',
      paymentOptions: {
        allowFullPayment: true,
        allowDeposit: true,
        depositAmount: 140000,
        allowInstalments: true,
        instalmentCount: 2,
      },
      technologies: ['Node.js', 'Express.js', 'MongoDB', 'Mongoose', 'REST APIs', 'Auth & RBAC', 'API Security', 'Cloud Deployment'],
      outcomes: [
        'Design and build scalable RESTful APIs with Node.js and Express.js',
        'Model relational and document schemas effectively in MongoDB Atlas',
        'Implement secure token verification, RBAC, rate limiting, and audit trails',
        'Integrate payment gateways, email notifications, and file storage cleanly',
        'Deploy and maintain live backend services in production',
      ],
      prerequisites: ['A laptop with reliable internet access', 'Logical problem-solving mindset and commitment to practical labs'],
      published: true,
      displayOrder: 2,
    });

    await LearningModule.insertMany(
      BACKEND_MODULES.map((m) => ({
        programme: backend._id,
        ...m,
        lessons: [
          { title: `${m.title} — Architecture & Patterns`, durationMinutes: 60 },
          { title: `${m.title} — Hands-on Engineering Lab`, durationMinutes: 50 },
        ],
      }))
    );
    console.log('[SOLVENN][Seed] Created Backend Development programme & 12 modules.');
  }

  // 4. Seed Open Upcoming Cohorts (dates relative to current date)
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const deadline = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000);
  const endDate = new Date(nextMonth.getTime() + 112 * 24 * 60 * 60 * 1000);

  const feCohortExists = await Cohort.findOne({ code: 'SOL-FE-2027-Q1' });
  if (!feCohortExists) {
    await Cohort.create({
      name: 'Frontend Cohort 01',
      code: 'SOL-FE-2027-Q1',
      programme: frontend._id,
      startDate: nextMonth,
      endDate,
      registrationDeadline: deadline,
      capacity: 40,
      scheduleSummary: 'Tue & Thu • 7:00 PM WAT (Live via Google Meet)',
      status: 'upcoming',
    });
    console.log('[SOLVENN][Seed] Created Frontend Cohort 01.');
  }

  const beCohortExists = await Cohort.findOne({ code: 'SOL-BE-2027-Q1' });
  if (!beCohortExists) {
    await Cohort.create({
      name: 'Backend Cohort 01',
      code: 'SOL-BE-2027-Q1',
      programme: backend._id,
      startDate: nextMonth,
      endDate,
      registrationDeadline: deadline,
      capacity: 35,
      scheduleSummary: 'Mon & Wed • 7:00 PM WAT (Live via Google Meet)',
      status: 'upcoming',
    });
    console.log('[SOLVENN][Seed] Created Backend Cohort 01.');
  }

  console.log('[SOLVENN][Seed] Seed completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('[SOLVENN][Seed] Error:', err);
  process.exit(1);
});
