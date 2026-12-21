# SOLVENN Deployment Guide

Target production architecture:
- **Frontend:** Vercel (`frontend/`)
- **Backend API:** Render (`backend/`)
- **Database:** MongoDB Atlas

---

## 1. Database (MongoDB Atlas)
1. Provision a MongoDB Atlas cluster in your preferred region.
2. Enable database user credentials and network access for your Render service.
3. Run the initial seed and Super Admin provisioning once from a secure machine pointing to your production `MONGODB_URI`:
   ```bash
   cd backend
   npm run seed
   npm run provision:super-admin
   ```

## 2. Backend API (Render)
1. Create a new **Web Service** on Render connected to this repository.
2. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add all environment variables from `backend/.env.example`:
   - `NODE_ENV=production`
   - `MONGODB_URI`
   - `FIREBASE_SERVICE_ACCOUNT`
   - `PAYSTACK_SECRET_KEY`
   - `PAYSTACK_WEBHOOK_SECRET`
   - `RESEND_API_KEY`
   - `EMAIL_FROM`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `FRONTEND_URL=https://your-solven-domain.vercel.app`
4. Copy the live Render URL (e.g. `https://solven-api.onrender.com`) and configure the Paystack Webhook URL to `https://solven-api.onrender.com/api/payments/webhook`.

## 3. Frontend Web Application (Vercel)
1. Import this repository into Vercel.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add `frontend/vercel.json` SPA rewrites (already included) so React Router client-side routes work on refresh.
4. Set environment variables:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_API_BASE_URL=https://solven-api.onrender.com/api`
   - `VITE_PAYSTACK_PUBLIC_KEY`
5. Add your Vercel production domain to Firebase Authentication **Authorized Domains**.
