import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser, requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification, getJobById, listJobs } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbCreateNotification, sbGetJobById, sbListJobs } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mine = searchParams.get("mine") === "true";
    const user = mine ? await getSessionUser() : null;

    if (mine && !user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const opts = {
      q: searchParams.get("q") || undefined,
      profession: searchParams.get("profession") || undefined,
      location: searchParams.get("location") || undefined,
      customerId: mine && user ? user.id : undefined,
      includeDrafts: mine,
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined,
    };

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const jobs = await sbListJobs(client, opts);
      return NextResponse.json({ jobs });
    }

    const jobs = listJobs(opts);
    return NextResponse.json({ jobs });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["customer", "admin"]);
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      profession?: string;
      required_skills?: string[];
      location?: string;
      budget_min?: number;
      budget_max?: number;
      duration?: string;
      required_workers?: number;
      preferred_start_date?: string;
      contact_info?: string;
      status?: "draft" | "published";
    };

    const title = (body.title || "").trim();
    const description = (body.description || "").trim();
    const profession = (body.profession || "").trim();
    const location = (body.location || "").trim();

    if (!title || !description || !profession || !location) {
      return NextResponse.json(
        { error: "Title, profession, location, and description are required." },
        { status: 400 }
      );
    }

    const status = body.status === "draft" ? "draft" : "published";
    const budgetMin = Math.max(0, Number(body.budget_min) || 0);
    const budgetMax = Math.max(budgetMin, Number(body.budget_max) || budgetMin);
    const requiredWorkers = Math.max(1, Number(body.required_workers) || 1);
    const requiredSkills = Array.isArray(body.required_skills)
      ? body.required_skills.map((s) => s.trim()).filter(Boolean)
      : [];

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const { data: inserted, error } = await client
        .from("jobs")
        .insert({
          customer_id: user.id,
          title,
          description,
          profession,
          required_skills: requiredSkills,
          location,
          budget_min: budgetMin,
          budget_max: budgetMax,
          duration: (body.duration || "Flexible").trim(),
          required_workers: requiredWorkers,
          preferred_start_date: (body.preferred_start_date || "").trim(),
          contact_info: (body.contact_info || user.phone || user.email).trim(),
          status,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        return NextResponse.json({ error: error?.message || "Could not post job." }, { status: 400 });
      }

      if (status === "published") {
        const { data: matchingWorkers } = await client
          .from("worker_profiles")
          .select("user_id")
          .ilike("profession", profession)
          .eq("profile_visibility", "public");

        for (const w of matchingWorkers || []) {
          await sbCreateNotification(client, {
            userId: w.user_id,
            title: `New ${profession} Job in ${location}`,
            message: `${user.full_name} posted "${title}"`,
            type: "job_match",
            link: `/jobs/${inserted.id}`,
          });
        }
      }

      const created = await sbGetJobById(client, inserted.id);
      return NextResponse.json({ job: created }, { status: 201 });
    }

    const id = `job-${crypto.randomUUID()}`;
    const db = getDb();
    db.prepare(
      `INSERT INTO jobs (
        id, customer_id, title, description, profession, required_skills,
        location, budget_min, budget_max, duration, required_workers,
        preferred_start_date, contact_info, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
      title,
      description,
      profession,
      JSON.stringify(requiredSkills),
      location,
      budgetMin,
      budgetMax,
      (body.duration || "Flexible").trim(),
      requiredWorkers,
      (body.preferred_start_date || "").trim(),
      (body.contact_info || user.phone || user.email).trim(),
      status
    );

    if (status === "published") {
      const matchingWorkers = db
        .prepare(
          `SELECT user_id FROM worker_profiles WHERE LOWER(profession) = LOWER(?) AND profile_visibility = 'public'`
        )
        .all(profession) as Array<{ user_id: string }>;

      for (const w of matchingWorkers) {
        createNotification({
          userId: w.user_id,
          title: `New ${profession} Job in ${location}`,
          message: `${user.full_name} posted "${title}"`,
          type: "job_match",
          link: `/jobs/${id}`,
        });
      }
    }

    const created = getJobById(id);
    return NextResponse.json({ job: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
