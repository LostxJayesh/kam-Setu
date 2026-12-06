import crypto from "node:crypto";
import { computeProfileCompletion, getDb } from "@/lib/db";
import type {
  HiringEnquiry,
  Job,
  JobApplication,
  NotificationItem,
  PortfolioProject,
  ReportItem,
  Review,
  User,
  VerificationRequest,
  WorkerProfile,
} from "@/types";

interface RawWorkerRow {
  id: string;
  user_id: string;
  worker_id: string;
  full_name: string;
  email: string;
  phone: string;
  profession: string;
  bio: string;
  experience_years: number;
  location: string;
  preferred_areas: string;
  preferred_work_type: string;
  latitude: number | null;
  longitude: number | null;
  availability: WorkerProfile["availability"];
  profile_image: string;
  verification_status: WorkerProfile["verification_status"];
  profile_visibility: WorkerProfile["profile_visibility"];
  show_phone: number;
  show_email: number;
  profile_views: number;
  onboarding_completed: number;
  created_at: string;
  updated_at: string;
  user_status: string;
}

function hydrateWorker(row: RawWorkerRow, includePrivateContact = false): WorkerProfile {
  const db = getDb();
  const skills = (
    db
      .prepare("SELECT skill_name FROM worker_skills WHERE worker_id = ? ORDER BY skill_name ASC")
      .all(row.id) as Array<{ skill_name: string }>
  ).map((s) => s.skill_name);

  const projRow = db
    .prepare("SELECT COUNT(*) as cnt FROM portfolio_projects WHERE worker_id = ?")
    .get(row.id) as { cnt: number };

  const revRow = db
    .prepare(
      `SELECT COALESCE(AVG(rating), 0) as avg_rating, COUNT(*) as cnt
       FROM reviews WHERE worker_id = ? AND moderation_status = 'approved'`
    )
    .get(row.id) as { avg_rating: number; cnt: number };

  const showPhone = Boolean(row.show_phone);
  const showEmail = Boolean(row.show_email);

  return {
    id: row.id,
    user_id: row.user_id,
    worker_id: row.worker_id,
    full_name: row.full_name,
    email: includePrivateContact || showEmail ? row.email : undefined,
    phone: includePrivateContact || showPhone ? row.phone : undefined,
    profession: row.profession,
    bio: row.bio,
    experience_years: row.experience_years,
    location: row.location,
    preferred_areas: row.preferred_areas,
    preferred_work_type: row.preferred_work_type,
    latitude: row.latitude,
    longitude: row.longitude,
    availability: row.availability,
    profile_image: row.profile_image,
    verification_status: row.verification_status,
    profile_visibility: row.profile_visibility,
    show_phone: showPhone,
    show_email: showEmail,
    profile_views: row.profile_views,
    onboarding_completed: Boolean(row.onboarding_completed),
    skills,
    rating_avg: Number((revRow.avg_rating || 0).toFixed(1)),
    review_count: revRow.cnt || 0,
    project_count: projRow.cnt || 0,
    completion_percentage: computeProfileCompletion({
      full_name: row.full_name,
      profession: row.profession,
      bio: row.bio,
      experience_years: row.experience_years,
      location: row.location,
      profile_image: row.profile_image,
      skillsCount: skills.length,
      projectsCount: projRow.cnt || 0,
    }),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export interface WorkerSearchFilters {
  q?: string;
  profession?: string;
  skill?: string;
  location?: string;
  minExperience?: number;
  availability?: string;
  verifiedOnly?: boolean;
  minRating?: number;
  sort?: "relevant" | "experience" | "rating" | "recent";
  limit?: number;
}

export function listPublicWorkers(filters: WorkerSearchFilters = {}): WorkerProfile[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT wp.*, u.full_name, u.email, u.phone, u.status as user_status
       FROM worker_profiles wp
       JOIN users u ON u.id = wp.user_id
       WHERE wp.profile_visibility = 'public' AND u.status = 'active'`
    )
    .all() as unknown as RawWorkerRow[];

  let workers = rows.map((r) => hydrateWorker(r, false));

  if (filters.profession && filters.profession !== "all") {
    const pLower = filters.profession.toLowerCase();
    workers = workers.filter((w) => w.profession.toLowerCase() === pLower);
  }

  if (filters.location) {
    const locLower = filters.location.toLowerCase();
    workers = workers.filter(
      (w) =>
        w.location.toLowerCase().includes(locLower) ||
        w.preferred_areas.toLowerCase().includes(locLower)
    );
  }

  if (filters.skill) {
    const skLower = filters.skill.toLowerCase();
    workers = workers.filter((w) =>
      w.skills.some((s) => s.toLowerCase().includes(skLower))
    );
  }

  if (filters.q) {
    const qLower = filters.q.toLowerCase();
    workers = workers.filter(
      (w) =>
        w.full_name.toLowerCase().includes(qLower) ||
        w.profession.toLowerCase().includes(qLower) ||
        w.location.toLowerCase().includes(qLower) ||
        w.bio.toLowerCase().includes(qLower) ||
        w.worker_id.toLowerCase().includes(qLower) ||
        w.skills.some((s) => s.toLowerCase().includes(qLower))
    );
  }

  if (typeof filters.minExperience === "number" && filters.minExperience > 0) {
    workers = workers.filter((w) => w.experience_years >= filters.minExperience!);
  }

  if (filters.availability && filters.availability !== "all") {
    workers = workers.filter((w) => w.availability === filters.availability);
  }

  if (filters.verifiedOnly) {
    workers = workers.filter((w) => w.verification_status === "verified");
  }

  if (typeof filters.minRating === "number" && filters.minRating > 0) {
    workers = workers.filter((w) => w.rating_avg >= filters.minRating!);
  }

  const sort = filters.sort || "relevant";
  workers.sort((a, b) => {
    if (sort === "experience") return b.experience_years - a.experience_years;
    if (sort === "rating") return b.rating_avg - a.rating_avg || b.review_count - a.review_count;
    if (sort === "recent") return b.updated_at.localeCompare(a.updated_at);
    // relevant: verified + available + rating + projects
    const scoreA =
      (a.verification_status === "verified" ? 30 : 0) +
      (a.availability === "available" ? 15 : 0) +
      a.rating_avg * 5 +
      a.project_count * 2;
    const scoreB =
      (b.verification_status === "verified" ? 30 : 0) +
      (b.availability === "available" ? 15 : 0) +
      b.rating_avg * 5 +
      b.project_count * 2;
    return scoreB - scoreA;
  });

  if (filters.limit && filters.limit > 0) {
    return workers.slice(0, filters.limit);
  }
  return workers;
}

export function getWorkerByUserId(userId: string): WorkerProfile | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT wp.*, u.full_name, u.email, u.phone, u.status as user_status
       FROM worker_profiles wp
       JOIN users u ON u.id = wp.user_id
       WHERE wp.user_id = ?`
    )
    .get(userId) as unknown as RawWorkerRow | undefined;

  if (!row) return null;
  return hydrateWorker(row, true);
}

export function getWorkerByCodeOrId(codeOrId: string, viewerUserId?: string): WorkerProfile | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT wp.*, u.full_name, u.email, u.phone, u.status as user_status
       FROM worker_profiles wp
       JOIN users u ON u.id = wp.user_id
       WHERE wp.worker_id = ? OR wp.id = ?`
    )
    .get(codeOrId, codeOrId) as unknown as RawWorkerRow | undefined;

  if (!row || row.user_status === "suspended") return null;
  const isOwner = viewerUserId && viewerUserId === row.user_id;
  if (row.profile_visibility === "private" && !isOwner) {
    return null;
  }
  return hydrateWorker(row, Boolean(isOwner));
}

export function getWorkerPortfolio(workerProfileId: string): PortfolioProject[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM portfolio_projects WHERE worker_id = ? ORDER BY completion_date DESC, created_at DESC`
    )
    .all(workerProfileId) as Array<{
    id: string;
    worker_id: string;
    title: string;
    description: string;
    category: string;
    location: string;
    media_urls: string;
    before_image: string;
    after_image: string;
    completion_date: string;
    verification_status: PortfolioProject["verification_status"];
    created_at: string;
  }>;

  return rows.map((r) => ({
    ...r,
    media_urls: safeJsonArray(r.media_urls),
  }));
}

export function getWorkerReviews(workerProfileId: string, includeHidden = false): Review[] {
  const db = getDb();
  const sql = includeHidden
    ? `SELECT r.*, u.full_name as customer_name, j.title as job_title
       FROM reviews r
       JOIN users u ON u.id = r.customer_id
       JOIN jobs j ON j.id = r.job_id
       WHERE r.worker_id = ?
       ORDER BY r.created_at DESC`
    : `SELECT r.*, u.full_name as customer_name, j.title as job_title
       FROM reviews r
       JOIN users u ON u.id = r.customer_id
       JOIN jobs j ON j.id = r.job_id
       WHERE r.worker_id = ? AND r.moderation_status = 'approved'
       ORDER BY r.created_at DESC`;

  return db.prepare(sql).all(workerProfileId) as unknown as Review[];
}

export function listJobs(options: {
  q?: string;
  profession?: string;
  location?: string;
  customerId?: string;
  includeDrafts?: boolean;
  limit?: number;
} = {}): Job[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT j.*, u.full_name as customer_name, u.customer_type,
        (SELECT COUNT(*) FROM job_applications ja WHERE ja.job_id = j.id AND ja.status <> 'withdrawn') as application_count
       FROM jobs j
       JOIN users u ON u.id = j.customer_id
       WHERE u.status = 'active'
       ORDER BY j.created_at DESC`
    )
    .all() as Array<{
    id: string;
    customer_id: string;
    customer_name: string;
    customer_type: string;
    title: string;
    description: string;
    profession: string;
    required_skills: string;
    location: string;
    budget_min: number;
    budget_max: number;
    duration: string;
    required_workers: number;
    preferred_start_date: string;
    contact_info: string;
    status: Job["status"];
    application_count: number;
    created_at: string;
    updated_at: string;
  }>;

  let jobs: Job[] = rows.map((r) => ({
    ...r,
    required_skills: safeJsonArray(r.required_skills),
  }));

  if (options.customerId) {
    jobs = jobs.filter((j) => j.customer_id === options.customerId);
  } else if (!options.includeDrafts) {
    jobs = jobs.filter((j) => j.status !== "draft" && j.status !== "closed");
  }

  if (options.profession && options.profession !== "all") {
    const pLower = options.profession.toLowerCase();
    jobs = jobs.filter((j) => j.profession.toLowerCase() === pLower);
  }

  if (options.location) {
    const locLower = options.location.toLowerCase();
    jobs = jobs.filter((j) => j.location.toLowerCase().includes(locLower));
  }

  if (options.q) {
    const qLower = options.q.toLowerCase();
    jobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(qLower) ||
        j.description.toLowerCase().includes(qLower) ||
        j.profession.toLowerCase().includes(qLower) ||
        j.location.toLowerCase().includes(qLower) ||
        j.required_skills.some((s) => s.toLowerCase().includes(qLower))
    );
  }

  if (options.limit && options.limit > 0) {
    return jobs.slice(0, options.limit);
  }
  return jobs;
}

export function getJobById(jobId: string): Job | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT j.*, u.full_name as customer_name, u.customer_type,
        (SELECT COUNT(*) FROM job_applications ja WHERE ja.job_id = j.id AND ja.status <> 'withdrawn') as application_count
       FROM jobs j
       JOIN users u ON u.id = j.customer_id
       WHERE j.id = ?`
    )
    .get(jobId) as
    | {
        id: string;
        customer_id: string;
        customer_name: string;
        customer_type: string;
        title: string;
        description: string;
        profession: string;
        required_skills: string;
        location: string;
        budget_min: number;
        budget_max: number;
        duration: string;
        required_workers: number;
        preferred_start_date: string;
        contact_info: string;
        status: Job["status"];
        application_count: number;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  if (!row) return null;
  return {
    ...row,
    required_skills: safeJsonArray(row.required_skills),
  };
}

export function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
     VALUES (?, ?, ?, ?, ?, ?, 0)`
  ).run(
    `notif-${crypto.randomUUID()}`,
    params.userId,
    params.title,
    params.message,
    params.type,
    params.link || ""
  );
}

export function getUserNotifications(userId: string): NotificationItem[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`)
    .all(userId) as Array<{
    id: string;
    user_id: string;
    title: string;
    message: string;
    type: string;
    link: string;
    is_read: number;
    created_at: string;
  }>;

  return rows.map((r) => ({ ...r, is_read: Boolean(r.is_read) }));
}

export function getApplicationsForWorker(workerProfileId: string): JobApplication[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ja.* FROM job_applications ja
       WHERE ja.worker_id = ?
       ORDER BY ja.created_at DESC`
    )
    .all(workerProfileId) as Array<{
    id: string;
    job_id: string;
    worker_id: string;
    application_message: string;
    status: JobApplication["status"];
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    ...r,
    job: getJobById(r.job_id) || undefined,
  }));
}

export function getApplicationsForJob(jobId: string): JobApplication[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ja.* FROM job_applications ja
       WHERE ja.job_id = ?
       ORDER BY ja.created_at DESC`
    )
    .all(jobId) as Array<{
    id: string;
    job_id: string;
    worker_id: string;
    application_message: string;
    status: JobApplication["status"];
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    ...r,
    worker: getWorkerByCodeOrId(r.worker_id) || undefined,
  }));
}

export function getApplicationsForCustomer(customerId: string): JobApplication[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ja.* FROM job_applications ja
       JOIN jobs j ON j.id = ja.job_id
       WHERE j.customer_id = ?
       ORDER BY ja.created_at DESC`
    )
    .all(customerId) as Array<{
    id: string;
    job_id: string;
    worker_id: string;
    application_message: string;
    status: JobApplication["status"];
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    ...r,
    job: getJobById(r.job_id) || undefined,
    worker: getWorkerByCodeOrId(r.worker_id) || undefined,
  }));
}

export function getAdminOverview() {
  const db = getDb();
  const counts = {
    totalUsers: (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c,
    totalWorkers: (db.prepare("SELECT COUNT(*) as c FROM worker_profiles").get() as { c: number }).c,
    verifiedWorkers: (
      db.prepare("SELECT COUNT(*) as c FROM worker_profiles WHERE verification_status = 'verified'").get() as {
        c: number;
      }
    ).c,
    pendingVerifications: (
      db.prepare("SELECT COUNT(*) as c FROM verification_requests WHERE status = 'pending'").get() as { c: number }
    ).c,
    totalProjects: (db.prepare("SELECT COUNT(*) as c FROM portfolio_projects").get() as { c: number }).c,
    totalJobs: (db.prepare("SELECT COUNT(*) as c FROM jobs").get() as { c: number }).c,
    completedJobs: (
      db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'completed'").get() as { c: number }
    ).c,
    totalApplications: (db.prepare("SELECT COUNT(*) as c FROM job_applications").get() as { c: number }).c,
    totalReviews: (db.prepare("SELECT COUNT(*) as c FROM reviews").get() as { c: number }).c,
    openReports: (db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'open'").get() as { c: number }).c,
  };

  const users = db
    .prepare(
      `SELECT id, email, full_name, role, phone, city, customer_type, status, preferred_language, created_at
       FROM users ORDER BY created_at DESC`
    )
    .all() as unknown as User[];

  const verifications = db
    .prepare(
      `SELECT vr.*, wp.worker_id as worker_code, wp.profession as worker_profession, u.full_name as worker_name
       FROM verification_requests vr
       JOIN worker_profiles wp ON wp.id = vr.worker_id
       JOIN users u ON u.id = wp.user_id
       ORDER BY CASE WHEN vr.status = 'pending' THEN 0 ELSE 1 END, vr.created_at DESC`
    )
    .all() as unknown as VerificationRequest[];

  const jobs = listJobs({ includeDrafts: true });

  const reviews = db
    .prepare(
      `SELECT r.*, u.full_name as customer_name, j.title as job_title
       FROM reviews r
       JOIN users u ON u.id = r.customer_id
       JOIN jobs j ON j.id = r.job_id
       ORDER BY r.created_at DESC`
    )
    .all() as unknown as Review[];

  const reports = db
    .prepare(
      `SELECT rp.*, u.full_name as reporter_name
       FROM reports rp
       JOIN users u ON u.id = rp.reporter_id
       ORDER BY CASE WHEN rp.status = 'open' THEN 0 ELSE 1 END, rp.created_at DESC`
    )
    .all() as unknown as ReportItem[];

  return { counts, users, verifications, jobs, reviews, reports };
}

export function getHiringEnquiriesForWorker(workerProfileId: string): HiringEnquiry[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT he.*, u.full_name as customer_name, u.phone as customer_phone
       FROM hiring_enquiries he
       JOIN users u ON u.id = he.customer_id
       WHERE he.worker_id = ?
       ORDER BY he.created_at DESC`
    )
    .all(workerProfileId) as unknown as HiringEnquiry[];
}

export function generateUniqueWorkerCode(): string {
  const db = getDb();
  for (let i = 0; i < 10; i++) {
    const code = `worker-${Math.floor(10000 + Math.random() * 89999)}`;
    const existing = db.prepare("SELECT id FROM worker_profiles WHERE worker_id = ?").get(code);
    if (!existing) return code;
  }
  return `worker-${Date.now().toString().slice(-6)}`;
}

function safeJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
