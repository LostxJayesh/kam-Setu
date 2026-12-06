import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedDatabaseIfEmpty } from "@/lib/seed";

let cachedDb: DatabaseSync | null = null;
let cachedDbPath: string | null = null;

function resolveDbPath(): string {
  return process.env.KAAMSETU_DB_PATH || path.join(process.cwd(), "data", "kaamsetu.db");
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('worker', 'customer', 'admin')),
      phone TEXT DEFAULT '',
      city TEXT DEFAULT '',
      customer_type TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
      preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS worker_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      worker_id TEXT UNIQUE NOT NULL,
      profession TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      experience_years INTEGER NOT NULL DEFAULT 0,
      location TEXT NOT NULL DEFAULT '',
      preferred_areas TEXT NOT NULL DEFAULT '',
      preferred_work_type TEXT NOT NULL DEFAULT 'Daily Wage',
      latitude REAL,
      longitude REAL,
      availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'busy', 'unavailable')),
      profile_image TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'not_submitted' CHECK (verification_status IN ('not_submitted', 'pending', 'verified', 'rejected')),
      profile_visibility TEXT NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private')),
      show_phone INTEGER NOT NULL DEFAULT 1,
      show_email INTEGER NOT NULL DEFAULT 0,
      profile_views INTEGER NOT NULL DEFAULT 0,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS worker_skills (
      id TEXT PRIMARY KEY,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      skill_name TEXT NOT NULL,
      UNIQUE (worker_id, skill_name)
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id TEXT PRIMARY KEY,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      media_urls TEXT NOT NULL DEFAULT '[]',
      before_image TEXT NOT NULL DEFAULT '',
      after_image TEXT NOT NULL DEFAULT '',
      completion_date TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      profession TEXT NOT NULL,
      required_skills TEXT NOT NULL DEFAULT '[]',
      location TEXT NOT NULL,
      budget_min INTEGER NOT NULL DEFAULT 0,
      budget_max INTEGER NOT NULL DEFAULT 0,
      duration TEXT NOT NULL DEFAULT '',
      required_workers INTEGER NOT NULL DEFAULT 1,
      preferred_start_date TEXT NOT NULL DEFAULT '',
      contact_info TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published' CHECK (
        status IN ('draft', 'published', 'applications_received', 'worker_selected', 'in_progress', 'completed', 'closed')
      ),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      application_message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (job_id, worker_id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      review_text TEXT NOT NULL DEFAULT '',
      moderation_status TEXT NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('approved', 'hidden')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (customer_id, job_id, worker_id)
    );

    CREATE TABLE IF NOT EXISTS saved_workers (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (customer_id, worker_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system',
      link TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verification_requests (
      id TEXT PRIMARY KEY,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      verification_type TEXT NOT NULL,
      document_reference TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
      reviewed_by TEXT REFERENCES users(id),
      review_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK (target_type IN ('worker', 'customer', 'job', 'review')),
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
      resolved_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS hiring_enquiries (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      worker_id TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_worker_profiles_profession ON worker_profiles(profession);
    CREATE INDEX IF NOT EXISTS idx_worker_profiles_location ON worker_profiles(location);
    CREATE INDEX IF NOT EXISTS idx_jobs_status_profession ON jobs(status, profession);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
  `);
}

export function getDb(): DatabaseSync {
  const targetPath = resolveDbPath();
  if (cachedDb && cachedDbPath === targetPath) {
    return cachedDb;
  }
  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  initSchema(db);
  seedDatabaseIfEmpty(db);
  cachedDb = db;
  cachedDbPath = targetPath;
  return db;
}

export function resetDbForTests(): void {
  if (cachedDb) {
    cachedDb.close();
    cachedDb = null;
    cachedDbPath = null;
  }
}

export function computeProfileCompletion(params: {
  full_name?: string;
  profession?: string;
  bio?: string;
  experience_years?: number;
  location?: string;
  profile_image?: string;
  skillsCount: number;
  projectsCount: number;
}): number {
  let score = 0;
  if (params.full_name && params.full_name.trim().length > 1) score += 15;
  if (params.profession && params.profession.trim().length > 1) score += 15;
  if (params.location && params.location.trim().length > 1) score += 15;
  if (typeof params.experience_years === "number" && params.experience_years >= 0) score += 10;
  if (params.bio && params.bio.trim().length >= 15) score += 15;
  if (params.profile_image && params.profile_image.trim().length > 0) score += 10;
  if (params.skillsCount >= 2) score += 10;
  else if (params.skillsCount === 1) score += 5;
  if (params.projectsCount >= 1) score += 10;
  return Math.min(100, score);
}
