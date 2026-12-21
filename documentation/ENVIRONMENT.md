# SOLVENN Environment & Integrations Guide

Never commit real `.env` files or service account credentials to Git. Use `.env.example` as templates.

---

## Frontend Environment Variables (`frontend/.env`)

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_API_BASE_URL=http://localhost:5000/api
VITE_PAYSTACK_PUBLIC_KEY=
```

## Backend Environment Variables (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/solven?retryWrites=true&w=majority
FIREBASE_SERVICE_ACCOUNT=
PAYSTACK_SECRET_KEY=
PAYSTACK_WEBHOOK_SECRET=
RESEND_API_KEY=
EMAIL_FROM=SOLVENN Academy <admissions@solvenn.academy>
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
FRONTEND_URL=http://localhost:5173

# Used only by `npm run provision:super-admin`
SUPER_ADMIN_EMAIL=superadmin@solvenn.academy
SUPER_ADMIN_NAME=SOLVENN Super Admin
SUPER_ADMIN_PASSWORD=ChangeMeNow123!
```

---

## Integration Configuration Checklist

### 1. MongoDB Atlas
1. Create a free/dedicated cluster in MongoDB Atlas.
2. Add your application IP / Render egress IPs in **Network Access**.
3. Create a database user and paste the connection string into `MONGODB_URI`.

### 2. Firebase Authentication & Admin SDK
1. Create a Firebase project and enable **Email/Password** and **Google** providers under **Authentication → Sign-in method**.
2. Register a Web App and copy `apiKey`, `authDomain`, `projectId` into `frontend/.env`.
3. Under **Project Settings → Service Accounts**, click **Generate New Private Key**.
4. Convert the JSON file into a single-line JSON string (or Base64-encode it) and paste it into `FIREBASE_SERVICE_ACCOUNT` in `backend/.env`.

### 3. Paystack Payments
1. From the Paystack Dashboard (**Settings → API Keys & Webhooks**):
   - Copy **Public Key** → `frontend/.env` (`VITE_PAYSTACK_PUBLIC_KEY`).
   - Copy **Secret Key** → `backend/.env` (`PAYSTACK_SECRET_KEY` and `PAYSTACK_WEBHOOK_SECRET`).
2. Set your **Webhook URL** in Paystack to:
   `https://<your-backend-domain>/api/payments/webhook`
3. Paystack webhook requests are verified via HMAC-SHA512 on the raw request body.

### 4. Resend Email
1. Create an API key in Resend and verify your sending domain.
2. Set `RESEND_API_KEY` and `EMAIL_FROM` in `backend/.env`.
3. If omitted in local development, emails safely log in dry-run mode without crashing the API.

### 5. Cloudinary File Storage
1. Copy `Cloud Name`, `API Key`, and `API Secret` from your Cloudinary dashboard into `backend/.env`.
2. Used for avatar uploads, instructor learning materials (PDF, docs, code, ZIP, images, video), assignment attachments, and student submissions.

### 6. Google Meet & Future Google Calendar API
- Initial release uses instructor-provided Google Meet links validated and stored on each `ClassSession`.
- `backend/services/calendarService.js` provides the clean adapter boundary (`scheduleSessionConference`) where Google Workspace / Calendar API OAuth2 auto-generation can be enabled later without changing controllers or schemas.
