# 🚀 KAAM-SETU — Digital Worker Identity, Portfolio & Employment Platform

**"Har Hunar Ki Pehchaan. Har Worker Ko Kaam."**
*Har Hunar Ki Pehchaan. Har Worker Ko Kaam. Empowering India's skilled & semi-skilled workers with digital QR identities, work portfolios, and direct job access.*

---

## 📌 Project Overview

**KAAM-SETU** is a full-stack web platform that bridges the gap between skilled workers and hiring customers in India.

It gives every skilled worker (electrician, plumber, carpenter, mason, painter, etc.) a **digital worker identity** with a shareable QR code, a **verified portfolio** with project evidence, and **direct job access** — while letting customers discover, match, and hire verified workers.

### 🎯 Problem
Skilled workers lacked a trusted digital presence, and customers had no efficient way to discover, verify, and hire them — leading to lost work opportunities and unverified profiles.

### 💡 Solution
A unified platform with:
- Worker profiles, skills, experience & availability
- Portfolio projects with before/after evidence
- Instant QR-based worker identity (scan & verify)
- Job lifecycle management (draft → published → … → completed → closed)
- Verified reviews tied to completed jobs
- AI-powered worker matching
- Multilingual support (English / Hindi / Marathi)

---

## ✨ Features

### Core Platform
- Responsive landing page with quick search (`/`)
- Authentication & RBAC for **Worker**, **Customer**, **Admin** (`/login`, `/register`)
- Worker discovery & search with filters (`/workers`)
- Job posting & lifecycle management (`/jobs`)
- Worker & customer dashboards (`/worker`, `/customer`)

### Trust & Safety
- Verification workflow (`not_submitted → pending → verified / rejected`) moderated by admin
- Review moderation (`approved / hidden`)
- Safety reports handling

### AI & Accessibility
- AI-powered worker matching (`/api/ai/match`)
- Voice-based onboarding & portfolio assist (`/api/ai/voice-profile`, `/api/ai/portfolio-assist`)
- Multilingual UI (English, Hindi, Marathi)

---

## 🛠 Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `qrcode`
- **Backend:** Next.js Route Handlers + built-in `node:sqlite` (`data/kaamsetu.db`) with signed HTTP-only session cookies + `crypto.scryptSync` password hashing
- **Supabase:** PostgreSQL + Row Level Security schema (optional migration path) — see `supabase/schema.sql`
- **AI:** Optional Gemini API (falls back to built-in multilingual NLP)

---

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open **http://localhost:3000**

### Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@kaamsetu.in` | `Admin@123` |
| Worker | `rahul@kaamsetu.in` | `Worker@123` |
| Customer | `priya@kaamsetu.in` | `Customer@123` |

### Admin Access
- Sign in at `/login` → redirected to the **Admin Control Center** at `/admin`
- Admin capabilities: platform overview & analytics, verification approvals/rejections, user suspension, job moderation, review moderation, safety report handling

### Other Scripts
```bash
npm run build   # production build
npm start       # serve production build
npm test        # run tests
```

---

## 📁 Project Structure

```
src/
  app/            # App Router pages, layouts & API routes
  components/     # Navbar, Footer, PortalShell, AppProvider, etc.
  lib/            # auth, db, queries, seed, i18n, AI helpers
  types/          # shared TypeScript types
public/           # static assets (logo, uploads)
Assets/          # source assets (logo.png)
supabase/        # Postgres + RLS schema
tests/           # tests
```

---

## 🏁 Hackathon Highlights

- Full-stack MVP in a single Next.js codebase (frontend + API routes + SQLite persistence)
- Role-based access control (Worker / Customer / Admin) with protected API routes
- Real-time-ish admin moderation dashboard
- Multilingual (EN / HI / MR) UI and AI fallback engine
- QR-based identity flow for workers

---

*KAAM-SETU — Making Every Skill Visible. Connecting Every Worker to Opportunity.*
