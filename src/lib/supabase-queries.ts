import type { SupabaseClient } from "@supabase/supabase-js";
import { computeProfileCompletion } from "@/lib/profile-utils";
import type { WorkerSearchFilters } from "@/lib/queries";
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

interface SbWorkerRow {
  id: string;
  user_id: string;
  worker_id: string;
  profession: string;
  bio: string;
  experience_years: number;
  location: string;
  preferred_areas: string | null;
  preferred_work_type: string | null;
  latitude: number | null;
  longitude: number | null;
  availability: WorkerProfile["availability"];
  profile_image: string | null;
  verification_status: WorkerProfile["verification_status"];
  profile_visibility: WorkerProfile["profile_visibility"];
  show_phone: boolean | null;
  show_email: boolean | null;
  profile_views: number | null;
  onboarding_completed: boolean | null;
  created_at: string;
  updated_at: string;
  users?: {
    full_name: string;
    email: string;
    phone: string | null;
    status: string;
  } | null;
  worker_skills?: Array<{ skill_name: string }>;
  portfolio_projects?: Array<{ id: string }>;
  reviews?: Array<{ rating: number; moderation_status?: string }>;
}

function hydrateSbWorker(row: SbWorkerRow, includePrivateContact = false): WorkerProfile {
  const skills = (row.worker_skills || []).map((s) => s.skill_name).sort();
  const projectCount = (row.portfolio_projects || []).length;
  const approvedReviews = (row.reviews || []).filter(
    (r) => !r.moderation_status || r.moderation_status === "approved"
  );
  const reviewCount = approvedReviews.length;
  const ratingAvg =
    reviewCount > 0
      ? Number(
          (
            approvedReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
            reviewCount
          ).toFixed(1)
        )
      : 0;

  const showPhone = row.show_phone ?? true;
  const showEmail = row.show_email ?? false;
  const fullName = row.users?.full_name || "Worker";
  const email = row.users?.email || "";
  const phone = row.users?.phone || "";

  return {
    id: row.id,
    user_id: row.user_id,
    worker_id: row.worker_id,
    full_name: fullName,
    email: includePrivateContact || showEmail ? email : undefined,
    phone: includePrivateContact || showPhone ? phone : undefined,
    profession: row.profession || "",
    bio: row.bio || "",
    experience_years: row.experience_years || 0,
    location: row.location || "",
    preferred_areas: row.preferred_areas || "",
    preferred_work_type: row.preferred_work_type || "Daily Wage",
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    availability: row.availability || "available",
    profile_image: row.profile_image || "",
    verification_status: row.verification_status || "not_submitted",
    profile_visibility: row.profile_visibility || "public",
    show_phone: showPhone,
    show_email: showEmail,
    profile_views: row.profile_views || 0,
    onboarding_completed: Boolean(row.onboarding_completed),
    skills,
    rating_avg: ratingAvg,
    review_count: reviewCount,
    project_count: projectCount,
    completion_percentage: computeProfileCompletion({
      full_name: fullName,
      profession: row.profession,
      bio: row.bio,
      experience_years: row.experience_years,
      location: row.location,
      profile_image: row.profile_image || "",
      skillsCount: skills.length,
      projectsCount: projectCount,
    }),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const WORKER_SELECT = `
  *,
  users ( full_name, email, phone, status ),
  worker_skills ( skill_name ),
  portfolio_projects ( id ),
  reviews ( rating, moderation_status )
`;

export async function sbListPublicWorkers(
  client: SupabaseClient,
  filters: WorkerSearchFilters = {}
): Promise<WorkerProfile[]> {
  const { data, error } = await client
    .from("worker_profiles")
    .select(WORKER_SELECT)
    .eq("profile_visibility", "public");

  if (error || !data) return [];

  let workers = (data as unknown as SbWorkerRow[])
    .filter((r) => !r.users || r.users.status === "active")
    .map((r) => hydrateSbWorker(r, false));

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
    if (sort === "rating")
      return b.rating_avg - a.rating_avg || b.review_count - a.review_count;
    if (sort === "recent") return b.updated_at.localeCompare(a.updated_at);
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

export async function sbGetWorkerByUserId(
  client: SupabaseClient,
  userId: string
): Promise<WorkerProfile | null> {
  const { data } = await client
    .from("worker_profiles")
    .select(WORKER_SELECT)
    .eq("user_id", userId)
    .maybeSingle();

  if (!data) return null;
  return hydrateSbWorker(data as unknown as SbWorkerRow, true);
}

export async function sbGetWorkerByCodeOrId(
  client: SupabaseClient,
  codeOrId: string,
  viewerUserId?: string
): Promise<WorkerProfile | null> {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      codeOrId
    );
  const query = client.from("worker_profiles").select(WORKER_SELECT);
  const { data } = await (isUuid
    ? query.eq("id", codeOrId)
    : query.eq("worker_id", codeOrId)
  ).maybeSingle();

  if (!data) return null;
  const row = data as unknown as SbWorkerRow;
  if (row.users?.status === "suspended") return null;
  const isOwner = Boolean(viewerUserId && viewerUserId === row.user_id);
  if (row.profile_visibility === "private" && !isOwner) return null;

  return hydrateSbWorker(row, isOwner);
}

export async function sbGetWorkerPortfolio(
  client: SupabaseClient,
  workerProfileId: string
): Promise<PortfolioProject[]> {
  const { data } = await client
    .from("portfolio_projects")
    .select("*")
    .eq("worker_id", workerProfileId)
    .order("created_at", { ascending: false });

  return ((data || []) as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    worker_id: String(r.worker_id),
    title: String(r.title || ""),
    description: String(r.description || ""),
    category: String(r.category || ""),
    location: String(r.location || ""),
    media_urls: Array.isArray(r.media_urls) ? r.media_urls.map(String) : [],
    before_image: String(r.before_image || ""),
    after_image: String(r.after_image || ""),
    completion_date: String(r.completion_date || ""),
    verification_status: (r.verification_status as PortfolioProject["verification_status"]) || "pending",
    created_at: String(r.created_at || ""),
  }));
}

export async function sbGetWorkerReviews(
  client: SupabaseClient,
  workerProfileId: string,
  includeHidden = false
): Promise<Review[]> {
  let query = client
    .from("reviews")
    .select("*, users ( full_name ), jobs ( title )")
    .eq("worker_id", workerProfileId)
    .order("created_at", { ascending: false });

  if (!includeHidden) {
    query = query.eq("moderation_status", "approved");
  }

  const { data } = await query;
  return ((data || []) as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    customer_id: String(r.customer_id),
    customer_name: (r.users as { full_name?: string } | null)?.full_name || "Customer",
    worker_id: String(r.worker_id),
    job_id: String(r.job_id),
    job_title: (r.jobs as { title?: string } | null)?.title || "",
    rating: Number(r.rating || 5),
    review_text: String(r.review_text || ""),
    moderation_status: (r.moderation_status as Review["moderation_status"]) || "approved",
    created_at: String(r.created_at || ""),
  }));
}

export async function sbListJobs(
  client: SupabaseClient,
  options: {
    q?: string;
    profession?: string;
    location?: string;
    customerId?: string;
    includeDrafts?: boolean;
    limit?: number;
  } = {}
): Promise<Job[]> {
  let query = client
    .from("jobs")
    .select("*, users ( full_name, customer_type, status ), job_applications ( id, status )")
    .order("created_at", { ascending: false });

  if (options.customerId) {
    query = query.eq("customer_id", options.customerId);
  }

  const { data } = await query;
  let jobs: Job[] = ((data || []) as Array<Record<string, unknown>>)
    .filter((r) => {
      const u = r.users as { status?: string } | null;
      return !u || u.status === "active";
    })
    .map((r) => {
      const u = r.users as { full_name?: string; customer_type?: string } | null;
      const apps = (r.job_applications as Array<{ status?: string }> | null) || [];
      return {
        id: String(r.id),
        customer_id: String(r.customer_id),
        customer_name: u?.full_name || "Customer",
        customer_type: u?.customer_type || "",
        title: String(r.title || ""),
        description: String(r.description || ""),
        profession: String(r.profession || ""),
        required_skills: Array.isArray(r.required_skills)
          ? r.required_skills.map(String)
          : [],
        location: String(r.location || ""),
        budget_min: Number(r.budget_min || 0),
        budget_max: Number(r.budget_max || 0),
        duration: String(r.duration || "Flexible"),
        required_workers: Number(r.required_workers || 1),
        preferred_start_date: String(r.preferred_start_date || ""),
        contact_info: String(r.contact_info || ""),
        status: (r.status as Job["status"]) || "published",
        application_count: apps.filter((a) => a.status !== "withdrawn").length,
        created_at: String(r.created_at || ""),
        updated_at: String(r.updated_at || ""),
      };
    });

  if (!options.customerId && !options.includeDrafts) {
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

export async function sbGetJobById(
  client: SupabaseClient,
  jobId: string
): Promise<Job | null> {
  const { data } = await client
    .from("jobs")
    .select("*, users ( full_name, customer_type ), job_applications ( id, status )")
    .eq("id", jobId)
    .maybeSingle();

  if (!data) return null;
  const r = data as Record<string, unknown>;
  const u = r.users as { full_name?: string; customer_type?: string } | null;
  const apps = (r.job_applications as Array<{ status?: string }> | null) || [];
  return {
    id: String(r.id),
    customer_id: String(r.customer_id),
    customer_name: u?.full_name || "Customer",
    customer_type: u?.customer_type || "",
    title: String(r.title || ""),
    description: String(r.description || ""),
    profession: String(r.profession || ""),
    required_skills: Array.isArray(r.required_skills)
      ? r.required_skills.map(String)
      : [],
    location: String(r.location || ""),
    budget_min: Number(r.budget_min || 0),
    budget_max: Number(r.budget_max || 0),
    duration: String(r.duration || "Flexible"),
    required_workers: Number(r.required_workers || 1),
    preferred_start_date: String(r.preferred_start_date || ""),
    contact_info: String(r.contact_info || ""),
    status: (r.status as Job["status"]) || "published",
    application_count: apps.filter((a) => a.status !== "withdrawn").length,
    created_at: String(r.created_at || ""),
    updated_at: String(r.updated_at || ""),
  };
}

export async function sbCreateNotification(
  client: SupabaseClient,
  params: {
    userId: string;
    title: string;
    message: string;
    type: string;
    link?: string;
  }
): Promise<void> {
  await client.from("notifications").insert({
    user_id: params.userId,
    title: params.title,
    message: params.message,
    type: params.type,
    link: params.link || "",
    is_read: false,
  });
}

export async function sbGetUserNotifications(
  client: SupabaseClient,
  userId: string
): Promise<NotificationItem[]> {
  const { data } = await client
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  return ((data || []) as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    user_id: String(r.user_id),
    title: String(r.title || ""),
    message: String(r.message || ""),
    type: String(r.type || "system"),
    link: String(r.link || ""),
    is_read: Boolean(r.is_read),
    created_at: String(r.created_at || ""),
  }));
}

export async function sbGetApplicationsForWorker(
  client: SupabaseClient,
  workerProfileId: string
): Promise<JobApplication[]> {
  const { data } = await client
    .from("job_applications")
    .select("*")
    .eq("worker_id", workerProfileId)
    .order("created_at", { ascending: false });

  const apps = (data || []) as Array<JobApplication>;
  const enriched: JobApplication[] = [];
  for (const a of apps) {
    const job = await sbGetJobById(client, a.job_id);
    enriched.push({ ...a, job: job || undefined });
  }
  return enriched;
}

export async function sbGetApplicationsForJob(
  client: SupabaseClient,
  jobId: string
): Promise<JobApplication[]> {
  const { data } = await client
    .from("job_applications")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false });

  const apps = (data || []) as Array<JobApplication>;
  const enriched: JobApplication[] = [];
  for (const a of apps) {
    const worker = await sbGetWorkerByCodeOrId(client, a.worker_id);
    enriched.push({ ...a, worker: worker || undefined });
  }
  return enriched;
}

export async function sbGetApplicationsForCustomer(
  client: SupabaseClient,
  customerId: string
): Promise<JobApplication[]> {
  const jobs = await sbListJobs(client, { customerId, includeDrafts: true });
  const jobMap = new Map(jobs.map((j) => [j.id, j]));
  if (jobs.length === 0) return [];

  const { data } = await client
    .from("job_applications")
    .select("*")
    .in("job_id", jobs.map((j) => j.id))
    .order("created_at", { ascending: false });

  const apps = (data || []) as Array<JobApplication>;
  const enriched: JobApplication[] = [];
  for (const a of apps) {
    const worker = await sbGetWorkerByCodeOrId(client, a.worker_id);
    enriched.push({ ...a, job: jobMap.get(a.job_id), worker: worker || undefined });
  }
  return enriched;
}

export async function sbGetHiringEnquiriesForWorker(
  client: SupabaseClient,
  workerProfileId: string
): Promise<HiringEnquiry[]> {
  const { data } = await client
    .from("hiring_enquiries")
    .select("*, users ( full_name, phone )")
    .eq("worker_id", workerProfileId)
    .order("created_at", { ascending: false });

  return ((data || []) as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    customer_id: String(r.customer_id),
    customer_name: (r.users as { full_name?: string } | null)?.full_name || "Customer",
    customer_phone: (r.users as { phone?: string } | null)?.phone || "",
    worker_id: String(r.worker_id),
    subject: String(r.subject || ""),
    message: String(r.message || ""),
    status: (r.status as HiringEnquiry["status"]) || "new",
    created_at: String(r.created_at || ""),
  }));
}

export async function sbGetAdminOverview(client: SupabaseClient) {
  const [usersRes, workersRes, projectsRes, jobs, appsRes, reviewsRes, verRes, repRes] =
    await Promise.all([
      client.from("users").select("*").order("created_at", { ascending: false }),
      client.from("worker_profiles").select("id, verification_status"),
      client.from("portfolio_projects").select("id"),
      sbListJobs(client, { includeDrafts: true }),
      client.from("job_applications").select("id"),
      client
        .from("reviews")
        .select("*, users ( full_name ), jobs ( title )")
        .order("created_at", { ascending: false }),
      client
        .from("verification_requests")
        .select("*, worker_profiles ( worker_id, profession, users ( full_name ) )")
        .order("created_at", { ascending: false }),
      client
        .from("reports")
        .select("*, users:reporter_id ( full_name )")
        .order("created_at", { ascending: false }),
    ]);

  const users = (usersRes.data || []) as User[];
  const workers = (workersRes.data || []) as Array<{ id: string; verification_status: string }>;
  const verifications: VerificationRequest[] = (
    (verRes.data || []) as Array<Record<string, unknown>>
  ).map((vr) => {
    const wp = vr.worker_profiles as {
      worker_id?: string;
      profession?: string;
      users?: { full_name?: string };
    } | null;
    return {
      id: String(vr.id),
      worker_id: String(vr.worker_id),
      worker_code: wp?.worker_id || "",
      worker_name: wp?.users?.full_name || "Worker",
      worker_profession: wp?.profession || "",
      verification_type: String(vr.verification_type || ""),
      document_reference: String(vr.document_reference || ""),
      notes: String(vr.notes || ""),
      status: (vr.status as VerificationRequest["status"]) || "pending",
      reviewed_by: vr.reviewed_by ? String(vr.reviewed_by) : null,
      review_notes: String(vr.review_notes || ""),
      created_at: String(vr.created_at || ""),
      updated_at: String(vr.updated_at || ""),
    };
  });

  const reviews: Review[] = ((reviewsRes.data || []) as Array<Record<string, unknown>>).map(
    (r) => ({
      id: String(r.id),
      customer_id: String(r.customer_id),
      customer_name: (r.users as { full_name?: string } | null)?.full_name || "Customer",
      worker_id: String(r.worker_id),
      job_id: String(r.job_id),
      job_title: (r.jobs as { title?: string } | null)?.title || "",
      rating: Number(r.rating || 5),
      review_text: String(r.review_text || ""),
      moderation_status: (r.moderation_status as Review["moderation_status"]) || "approved",
      created_at: String(r.created_at || ""),
    })
  );

  const reports: ReportItem[] = ((repRes.data || []) as Array<Record<string, unknown>>).map(
    (rp) => ({
      id: String(rp.id),
      reporter_id: String(rp.reporter_id),
      reporter_name: (rp.users as { full_name?: string } | null)?.full_name || "User",
      target_type: rp.target_type as ReportItem["target_type"],
      target_id: String(rp.target_id),
      reason: String(rp.reason || ""),
      details: String(rp.details || ""),
      status: (rp.status as ReportItem["status"]) || "open",
      resolved_by: rp.resolved_by ? String(rp.resolved_by) : null,
      created_at: String(rp.created_at || ""),
    })
  );

  const counts = {
    totalUsers: users.length,
    totalWorkers: workers.length,
    verifiedWorkers: workers.filter((w) => w.verification_status === "verified").length,
    pendingVerifications: verifications.filter((v) => v.status === "pending").length,
    totalProjects: (projectsRes.data || []).length,
    totalJobs: jobs.length,
    completedJobs: jobs.filter((j) => j.status === "completed").length,
    totalApplications: (appsRes.data || []).length,
    totalReviews: reviews.length,
    openReports: reports.filter((r) => r.status === "open").length,
  };

  return { counts, users, verifications, jobs, reviews, reports };
}
