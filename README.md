# KAAM-SETU

**Har Hunar Ki Pehchaan. Har Worker Ko Kaam.**  
*Digital Worker Identity, Portfolio & Employment Platform for India's Skilled & Semi-Skilled Workforce.*

## Key Features Implemented

### P0 – Core Platform
- **Responsive Blue & White Landing Page** (`/`) with quick search, featured workers, and latest jobs
- **Authentication & Role-Based Access Control** (`/login`, `/register`, `/forgot-password`) for **Worker**, **Customer**, and **Administrator**
- **Digital Worker Profiles** (`/workers/[workerCode]`, `/worker/profile`, `/worker/onboarding`) with unique Worker IDs (`worker-12345`), skills, experience, availability toggle, profile completion score, and privacy toggles (`profile_visibility`, `show_phone`, `show_email`)
- **Work Portfolio & Project Showcase** (`/worker/portfolio`) with local file upload (`/api/upload`), category tags, completion dates, and before-and-after photo evidence
- **Worker Discovery & Search** (`/workers`) with filters by profession, skill, city/area, experience, availability, verified-only, and sorting
- **Job Posting & Lifecycle Management** (`/jobs`, `/jobs/[id]`, `/customer/post-job`, `/customer/jobs`, `/customer/applications`, `/worker/applications`) supporting `draft → published → applications_received → worker_selected → in_progress → completed → closed`
- **Role-Specific Dashboards** (`/worker`, `/customer`, `/admin`)

### P1 – Trust & Accessibility Differentiators
- **QR-Based Digital Worker Identity** (`/worker/qr`, `/workers/[workerCode]`) with scannable QR code generation, PNG download, and printable ID card layout (never exposing private documents)
- **Trust & Verification System** (`/worker/profile`, `/admin`) with `not_submitted → pending → verified / rejected` states where verified badges are only granted by admin approval
- **Verified Customer Reviews** strictly enforced for completed jobs where the worker was selected
- **In-App Notification Center** (`/worker/notifications`, `/customer/notifications`) with unread badge and mark-read actions
- **Multilingual Interface** supporting **English**, **हिंदी (Hindi)**, and **मराठी (Marathi)**

### P2 – AI & Voice Accessibility
- **AI-Powered Worker Matching** (`/api/ai/match`) extracting profession, skills, location, and experience from natural language requests with match explanations
- **Voice-Based Profile Creation** (`/worker/onboarding`, `/api/ai/voice-profile`) supporting Marathi, Hindi, and English speech/text extraction with mandatory worker review before saving
- **AI-Assisted Portfolio Creation** (`/api/ai/portfolio-assist`) drafting titles and summaries strictly from the worker's real notes

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, `qrcode`
- **Backend & Persistence:** Next.js Route Handlers + built-in `node:sqlite` (`data/kaamsetu.db`) with signed HTTP-only session cookies and `crypto.scryptSync` password hashing
- **Supabase Migration Ready:** Complete PostgreSQL + Row Level Security schema in `supabase/schema.sql`
- **Optional Gemini AI:** Set `GEMINI_API_KEY` in `.env` (falls back seamlessly to built-in multilingual NLP when unset)

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Worker** | `rahul@kaamsetu.in` | `Worker@123` |
| **Customer** | `priya@kaamsetu.in` | `Customer@123` |
| **Admin** | `admin@kaamsetu.in` | `Admin@123` |

## Acceptance & Verification

```bash
npm run build
npm test
```
