export type UserRole = "worker" | "customer" | "admin";
export type UserStatus = "active" | "suspended";
export type Language = "en" | "hi" | "mr";

export type AvailabilityStatus = "available" | "busy" | "unavailable";
export type VerificationStatus = "not_submitted" | "pending" | "verified" | "rejected";
export type ProfileVisibility = "public" | "private";

export type JobStatus =
  | "draft"
  | "published"
  | "applications_received"
  | "worker_selected"
  | "in_progress"
  | "completed"
  | "closed";

export type ApplicationStatus =
  | "pending"
  | "shortlisted"
  | "accepted"
  | "rejected"
  | "withdrawn";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string;
  city: string;
  customer_type: string;
  status: UserStatus;
  preferred_language: Language;
  created_at: string;
}

export interface WorkerProfile {
  id: string;
  user_id: string;
  worker_id: string;
  full_name: string;
  email?: string;
  phone?: string;
  profession: string;
  bio: string;
  experience_years: number;
  location: string;
  preferred_areas: string;
  preferred_work_type: string;
  latitude: number | null;
  longitude: number | null;
  availability: AvailabilityStatus;
  profile_image: string;
  verification_status: VerificationStatus;
  profile_visibility: ProfileVisibility;
  show_phone: boolean;
  show_email: boolean;
  profile_views: number;
  onboarding_completed: boolean;
  skills: string[];
  rating_avg: number;
  review_count: number;
  project_count: number;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface PortfolioProject {
  id: string;
  worker_id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  media_urls: string[];
  before_image: string;
  after_image: string;
  completion_date: string;
  verification_status: "pending" | "verified" | "rejected";
  created_at: string;
}

export interface Job {
  id: string;
  customer_id: string;
  customer_name?: string;
  customer_type?: string;
  title: string;
  description: string;
  profession: string;
  required_skills: string[];
  location: string;
  budget_min: number;
  budget_max: number;
  duration: string;
  required_workers: number;
  preferred_start_date: string;
  contact_info: string;
  status: JobStatus;
  application_count?: number;
  created_at: string;
  updated_at: string;
}

export interface JobApplication {
  id: string;
  job_id: string;
  worker_id: string;
  application_message: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  job?: Job;
  worker?: WorkerProfile;
}

export interface Review {
  id: string;
  customer_id: string;
  customer_name: string;
  worker_id: string;
  job_id: string;
  job_title?: string;
  rating: number;
  review_text: string;
  moderation_status: "approved" | "hidden";
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface VerificationRequest {
  id: string;
  worker_id: string;
  worker_code?: string;
  worker_name?: string;
  worker_profession?: string;
  verification_type: string;
  document_reference: string;
  notes: string;
  status: "pending" | "verified" | "rejected";
  reviewed_by: string | null;
  review_notes: string;
  created_at: string;
  updated_at: string;
}

export interface ReportItem {
  id: string;
  reporter_id: string;
  reporter_name?: string;
  target_type: "worker" | "customer" | "job" | "review";
  target_id: string;
  reason: string;
  details: string;
  status: "open" | "resolved" | "dismissed";
  resolved_by: string | null;
  created_at: string;
}

export interface HiringEnquiry {
  id: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  worker_id: string;
  worker_name?: string;
  subject: string;
  message: string;
  status: "new" | "replied" | "closed";
  created_at: string;
}
