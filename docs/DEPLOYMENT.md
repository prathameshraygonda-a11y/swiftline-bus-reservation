# Cloud Deployment Guide (Vercel + Render + Cloud PostgreSQL)

## Architecture Overview
- **Frontend**: React + Vite + Tailwind CSS hosted on **Vercel**
- **Backend API**: Node.js + Express.js hosted on **Render**
- **Database**: Managed Cloud **PostgreSQL** on **Neon**, **Supabase**, or **Render PostgreSQL**

---

## Step 1: Provision a Cloud PostgreSQL Database
1. Create a free PostgreSQL database on [Neon](https://neon.tech), [Supabase](https://supabase.com), or **Render PostgreSQL**.
2. Copy the connection string (`DATABASE_URL`), e.g.:
   `postgresql://user:password@ep-example-host.us-east-2.aws.neon.tech/swiftline?sslmode=require`
3. Run the schema script against your cloud database (or let the backend auto-initialize on first boot when `AUTO_SEED=true`):
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   ```

---

## Step 2: Deploy Backend on Render
1. Push this repository to GitHub/GitLab.
2. In Render Dashboard, click **New + → Web Service** (or **Blueprint** using `backend/render.yaml`).
3. Configure service settings:
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Configure **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `PORT` = `10000`
   - `JWT_SECRET` = *(strong 64-character random string)*
   - `JWT_EXPIRES_IN` = `7d`
   - `DATABASE_URL` = *(your cloud PostgreSQL connection string)*
   - `DB_SSL` = `true`
   - `AUTO_SEED` = `true` *(seeds demo admin, routes, buses, and schedules if empty)*
   - `CORS_ORIGINS` = `https://your-vercel-app.vercel.app`
5. Deploy and verify `https://your-render-service.onrender.com/api/health` returns `{"status":"ok","databaseMode":"pg"}`.

---

## Step 3: Deploy Frontend on Vercel
1. In Vercel Dashboard, click **Add New → Project** and import your repository.
2. Configure project settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL` = `https://your-render-service.onrender.com/api`
4. Deploy! `frontend/vercel.json` automatically configures SPA routing rewrites for React Router.
5. Update Render's `CORS_ORIGINS` environment variable if your final Vercel URL differs, then trigger a Render restart.
