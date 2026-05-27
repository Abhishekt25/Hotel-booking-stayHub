# StayHub — Hotel Booking Platform (PostgreSQL + Prisma)

Full-stack MERN-style app migrated to PostgreSQL via Prisma ORM.

---

##  Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + TypeScript + TailwindCSS |
| Backend | Node.js + Express + TypeScript |
| Database | **PostgreSQL** |
| ORM | Prisma |
| Auth | JWT access + refresh tokens |
| Payments | Razorpay (test mode) |

---

## ⚡ Quick Start

### 1. PostgreSQL Setup

**Option A — Local (recommended for dev)**
```bash
# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE USER stayhub WITH PASSWORD 'password';"
sudo -u postgres psql -c "CREATE DATABASE stayhub OWNER stayhub;"
```

**Option B — Docker**
```bash
docker run --name stayhub-pg \
  -e POSTGRES_USER=stayhub \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=stayhub \
  -p 5432:5432 -d postgres:16
```

**Option C — Cloud (free tier)**
- [Neon](https://neon.tech) — serverless PostgreSQL, free tier
- [Supabase](https://supabase.com) — PostgreSQL + extras, free tier
- [Railway](https://railway.app) — $5 credit/month free

### 2. Backend Setup

```bash
cd backend
npm install

# Copy and configure .env
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT secrets, Razorpay keys

# Generate Prisma client
npm run db:generate

# Push schema to database (creates all tables)
npm run db:push
# OR for production with migrations:
npm run db:migrate

# Seed demo data
npm run seed

# Start dev server
npm run dev
```

### 3. Docker Setup

This repository includes Docker support for local development with PostgreSQL, backend, and frontend services.

```bash
# Build and start the app
docker compose up --build
```

The services will be available at:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5173`
- PostgreSQL: `localhost:5432`

#### Notes
- The backend service uses `backend/.env.example` and overrides `DATABASE_URL` to connect to the `postgres` container.
- The frontend service uses `frontend/.env.example` and points `VITE_API_URL` to the backend container.
- For a production-ready Docker setup, remove the volume mounts and switch the backend to `npm start` after `npm run build`.

