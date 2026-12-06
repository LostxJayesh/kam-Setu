-- KAAM-SETU PostgreSQL / Supabase Schema (Idempotent Upgrade + RLS + Auth Trigger)
-- Run this entire script in your Supabase Dashboard -> SQL Editor.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users table (mirrors auth.users profile metadata)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'worker' CHECK (role IN ('worker', 'customer', 'admin')),
  phone TEXT DEFAULT '',
  city TEXT DEFAULT '',
  customer_type TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Worker Profiles
CREATE TABLE IF NOT EXISTS public.worker_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  worker_id TEXT NOT NULL UNIQUE,
  profession TEXT NOT NULL DEFAULT '',
  bio TEXT DEFAULT '',
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  location TEXT NOT NULL DEFAULT '',
  preferred_areas TEXT DEFAULT '',
  preferred_work_type TEXT DEFAULT 'Daily Wage',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'busy', 'unavailable')),
  profile_image TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'not_submitted' CHECK (verification_status IN ('not_submitted', 'pending', 'verified', 'rejected')),
  profile_visibility TEXT NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private')),
  show_phone BOOLEAN NOT NULL DEFAULT TRUE,
  show_email BOOLEAN NOT NULL DEFAULT FALSE,
  profile_views INTEGER NOT NULL DEFAULT 0,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.worker_profiles ADD COLUMN IF NOT EXISTS preferred_areas TEXT DEFAULT '';
ALTER TABLE public.worker_profiles ADD COLUMN IF NOT EXISTS preferred_work_type TEXT DEFAULT 'Daily Wage';
ALTER TABLE public.worker_profiles ADD COLUMN IF NOT EXISTS show_phone BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.worker_profiles ADD COLUMN IF NOT EXISTS show_email BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.worker_profiles ADD COLUMN IF NOT EXISTS profile_views INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.worker_profiles ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Worker Skills
CREATE TABLE IF NOT EXISTS public.worker_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  UNIQUE (worker_id, skill_name)
);

-- 4. Portfolio Projects
CREATE TABLE IF NOT EXISTS public.portfolio_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'General Work',
  location TEXT DEFAULT '',
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  before_image TEXT DEFAULT '',
  after_image TEXT DEFAULT '',
  completion_date TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.portfolio_projects ADD COLUMN IF NOT EXISTS location TEXT DEFAULT '';
ALTER TABLE public.portfolio_projects ADD COLUMN IF NOT EXISTS before_image TEXT DEFAULT '';
ALTER TABLE public.portfolio_projects ADD COLUMN IF NOT EXISTS after_image TEXT DEFAULT '';

-- 5. Jobs
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  profession TEXT NOT NULL,
  required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  location TEXT NOT NULL,
  budget_min INTEGER NOT NULL DEFAULT 0,
  budget_max INTEGER NOT NULL DEFAULT 0,
  duration TEXT DEFAULT 'Flexible',
  required_workers INTEGER NOT NULL DEFAULT 1,
  preferred_start_date TEXT DEFAULT '',
  contact_info TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (
    status IN ('draft', 'published', 'applications_received', 'worker_selected', 'in_progress', 'completed', 'closed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS required_workers INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS preferred_start_date TEXT DEFAULT '';
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS contact_info TEXT DEFAULT '';

-- 6. Job Applications
CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  application_message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id, worker_id)
);

-- 7. Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL DEFAULT '',
  moderation_status TEXT NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('approved', 'hidden')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, job_id, worker_id)
);

ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT 'approved';

-- 8. Saved Workers
CREATE TABLE IF NOT EXISTS public.saved_workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, worker_id)
);

-- 9. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system',
  link TEXT DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS link TEXT DEFAULT '';

-- 10. Verification Requests
CREATE TABLE IF NOT EXISTS public.verification_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL,
  document_reference TEXT NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  reviewed_by UUID REFERENCES public.users(id),
  review_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.verification_requests ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '';
ALTER TABLE public.verification_requests ADD COLUMN IF NOT EXISTS review_notes TEXT DEFAULT '';

-- 11. Reports
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('worker', 'customer', 'job', 'review')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  resolved_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Hiring Enquiries
CREATE TABLE IF NOT EXISTS public.hiring_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper: Admin Check without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id::text = auth.uid()::text AND role = 'admin'
  );
$$;

-- Helper: Increment profile views safely from public viewers
CREATE OR REPLACE FUNCTION public.increment_worker_views(p_worker_profile_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.worker_profiles
  SET profile_views = profile_views + 1
  WHERE id::text = p_worker_profile_id::text;
END;
$$;

-- Trigger: Automatically create public.users & worker_profiles on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_full_name TEXT;
  v_phone TEXT;
  v_city TEXT;
  v_customer_type TEXT;
  v_lang TEXT;
  v_worker_code TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'worker');
  IF v_role NOT IN ('worker', 'customer', 'admin') THEN
    v_role := 'worker';
  END IF;

  v_full_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1));
  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');
  v_city := COALESCE(NEW.raw_user_meta_data->>'city', '');
  v_customer_type := COALESCE(NEW.raw_user_meta_data->>'customer_type', '');
  v_lang := COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en');
  IF v_lang NOT IN ('en', 'hi', 'mr') THEN
    v_lang := 'en';
  END IF;

  INSERT INTO public.users (id, email, full_name, role, phone, city, customer_type, status, preferred_language)
  VALUES (NEW.id, NEW.email, v_full_name, v_role, v_phone, v_city, v_customer_type, 'active', v_lang)
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'worker' THEN
    v_worker_code := 'worker-' || floor(10000 + random() * 89999)::INT::TEXT;
    INSERT INTO public.worker_profiles (user_id, worker_id, profession, location, availability, verification_status, profile_visibility)
    VALUES (NEW.id, v_worker_code, '', v_city, 'available', 'not_submitted', 'public')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hiring_enquiries ENABLE ROW LEVEL SECURITY;

-- Policies: users
DROP POLICY IF EXISTS "Users readable by public or self" ON public.users;
CREATE POLICY "Users readable by public or self" ON public.users
  FOR SELECT USING (status = 'active' OR id::text = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Users insert self" ON public.users;
CREATE POLICY "Users insert self" ON public.users
  FOR INSERT WITH CHECK (id::text = auth.uid()::text);

DROP POLICY IF EXISTS "Users update self or admin" ON public.users;
CREATE POLICY "Users update self or admin" ON public.users
  FOR UPDATE USING (id::text = auth.uid()::text OR public.is_admin());

-- Policies: worker_profiles
DROP POLICY IF EXISTS "Public worker profiles viewable when public" ON public.worker_profiles;
CREATE POLICY "Public worker profiles viewable when public" ON public.worker_profiles
  FOR SELECT USING (profile_visibility = 'public' OR user_id::text = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Workers manage own profile" ON public.worker_profiles;
CREATE POLICY "Workers manage own profile" ON public.worker_profiles
  FOR ALL USING (user_id::text = auth.uid()::text OR public.is_admin());

-- Policies: worker_skills
DROP POLICY IF EXISTS "Worker skills readable" ON public.worker_skills;
CREATE POLICY "Worker skills readable" ON public.worker_skills
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Workers manage own skills" ON public.worker_skills;
CREATE POLICY "Workers manage own skills" ON public.worker_skills
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = worker_skills.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
    OR public.is_admin()
  );

-- Policies: portfolio_projects
DROP POLICY IF EXISTS "Portfolio readable" ON public.portfolio_projects;
CREATE POLICY "Portfolio readable" ON public.portfolio_projects
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Workers manage own portfolio" ON public.portfolio_projects;
CREATE POLICY "Workers manage own portfolio" ON public.portfolio_projects
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = portfolio_projects.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
    OR public.is_admin()
  );

-- Policies: jobs
DROP POLICY IF EXISTS "Published jobs readable by all" ON public.jobs;
CREATE POLICY "Published jobs readable by all" ON public.jobs
  FOR SELECT USING (status <> 'draft' OR customer_id::text = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Customers manage own jobs" ON public.jobs;
CREATE POLICY "Customers manage own jobs" ON public.jobs
  FOR ALL USING (customer_id::text = auth.uid()::text OR public.is_admin());

-- Policies: job_applications
DROP POLICY IF EXISTS "Applications visible to worker or job owner" ON public.job_applications;
CREATE POLICY "Applications visible to worker or job owner" ON public.job_applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = job_applications.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id::text = job_applications.job_id::text AND j.customer_id::text = auth.uid()::text
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Workers create own applications" ON public.job_applications;
CREATE POLICY "Workers create own applications" ON public.job_applications
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = job_applications.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Worker or customer updates application" ON public.job_applications;
CREATE POLICY "Worker or customer updates application" ON public.job_applications
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = job_applications.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id::text = job_applications.job_id::text AND j.customer_id::text = auth.uid()::text
    )
    OR public.is_admin()
  );

-- Policies: reviews
DROP POLICY IF EXISTS "Approved reviews readable" ON public.reviews;
CREATE POLICY "Approved reviews readable" ON public.reviews
  FOR SELECT USING (moderation_status = 'approved' OR customer_id::text = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Customers insert review for completed job" ON public.reviews;
CREATE POLICY "Customers insert review for completed job" ON public.reviews
  FOR INSERT WITH CHECK (
    customer_id::text = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.jobs j
      JOIN public.job_applications ja ON ja.job_id::text = j.id::text
      WHERE j.id::text = reviews.job_id::text
        AND j.customer_id::text = auth.uid()::text
        AND j.status = 'completed'
        AND ja.worker_id::text = reviews.worker_id::text
        AND ja.status = 'accepted'
    )
  );

DROP POLICY IF EXISTS "Admin moderates reviews" ON public.reviews;
CREATE POLICY "Admin moderates reviews" ON public.reviews
  FOR UPDATE USING (public.is_admin());

-- Policies: saved_workers
DROP POLICY IF EXISTS "Customers manage saved workers" ON public.saved_workers;
CREATE POLICY "Customers manage saved workers" ON public.saved_workers
  FOR ALL USING (customer_id::text = auth.uid()::text);

-- Policies: notifications
DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT USING (user_id::text = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users create notifications" ON public.notifications;
CREATE POLICY "Authenticated users create notifications" ON public.notifications
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE USING (user_id::text = auth.uid()::text);

-- Policies: verification_requests
DROP POLICY IF EXISTS "Workers and admins view verification requests" ON public.verification_requests;
CREATE POLICY "Workers and admins view verification requests" ON public.verification_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = verification_requests.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Workers submit verification requests" ON public.verification_requests;
CREATE POLICY "Workers submit verification requests" ON public.verification_requests
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = verification_requests.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Admins update verification requests" ON public.verification_requests;
CREATE POLICY "Admins update verification requests" ON public.verification_requests
  FOR UPDATE USING (public.is_admin());

-- Policies: reports
DROP POLICY IF EXISTS "Reporters and admins view reports" ON public.reports;
CREATE POLICY "Reporters and admins view reports" ON public.reports
  FOR SELECT USING (reporter_id::text = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Users create reports" ON public.reports;
CREATE POLICY "Users create reports" ON public.reports
  FOR INSERT WITH CHECK (reporter_id::text = auth.uid()::text);

DROP POLICY IF EXISTS "Admins update reports" ON public.reports;
CREATE POLICY "Admins update reports" ON public.reports
  FOR UPDATE USING (public.is_admin());

-- Policies: hiring_enquiries
DROP POLICY IF EXISTS "Participants view hiring enquiries" ON public.hiring_enquiries;
CREATE POLICY "Participants view hiring enquiries" ON public.hiring_enquiries
  FOR SELECT USING (
    customer_id::text = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = hiring_enquiries.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Customers create hiring enquiries" ON public.hiring_enquiries;
CREATE POLICY "Customers create hiring enquiries" ON public.hiring_enquiries
  FOR INSERT WITH CHECK (customer_id::text = auth.uid()::text);

DROP POLICY IF EXISTS "Workers update hiring enquiries" ON public.hiring_enquiries;
CREATE POLICY "Workers update hiring enquiries" ON public.hiring_enquiries
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.worker_profiles wp
      WHERE wp.id::text = hiring_enquiries.worker_id::text AND wp.user_id::text = auth.uid()::text
    )
  );

-- Storage bucket for portfolio & profile uploads
INSERT INTO storage.buckets (id, name, public)
VALUES ('kaamsetu-media', 'kaamsetu-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read kaamsetu media" ON storage.objects;
CREATE POLICY "Public read kaamsetu media" ON storage.objects
  FOR SELECT USING (bucket_id = 'kaamsetu-media');

DROP POLICY IF EXISTS "Authenticated upload kaamsetu media" ON storage.objects;
CREATE POLICY "Authenticated upload kaamsetu media" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'kaamsetu-media' AND auth.uid() IS NOT NULL);
