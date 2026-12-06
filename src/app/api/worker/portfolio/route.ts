import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getWorkerByUserId, getWorkerPortfolio } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbGetWorkerByUserId, sbGetWorkerPortfolio } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireRole(["worker"]);
    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByUserId(client, user.id);
      if (!worker) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }
      const projects = await sbGetWorkerPortfolio(client, worker.id);
      return NextResponse.json({ projects });
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }
    const projects = getWorkerPortfolio(worker.id);
    return NextResponse.json({ projects });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["worker"]);
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      category?: string;
      location?: string;
      media_urls?: string[];
      before_image?: string;
      after_image?: string;
      completion_date?: string;
    };

    const title = (body.title || "").trim();
    const category = (body.category || "General Work").trim();
    if (!title || title.length < 3) {
      return NextResponse.json({ error: "Project title is required." }, { status: 400 });
    }

    const mediaUrls = Array.isArray(body.media_urls)
      ? body.media_urls.filter((u) => typeof u === "string" && u.trim().length > 0)
      : [];

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByUserId(client, user.id);
      if (!worker) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }
      const { data: created, error } = await client
        .from("portfolio_projects")
        .insert({
          worker_id: worker.id,
          title,
          description: (body.description || "").trim(),
          category,
          location: (body.location || worker.location || "").trim(),
          media_urls: mediaUrls,
          before_image: (body.before_image || "").trim(),
          after_image: (body.after_image || "").trim(),
          completion_date: (body.completion_date || new Date().toISOString().slice(0, 10)).trim(),
          verification_status: "pending",
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ project: created }, { status: 201 });
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }

    const id = `proj-${crypto.randomUUID()}`;
    const db = getDb();
    db.prepare(
      `INSERT INTO portfolio_projects (
        id, worker_id, title, description, category, location, media_urls,
        before_image, after_image, completion_date, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    ).run(
      id,
      worker.id,
      title,
      (body.description || "").trim(),
      category,
      (body.location || worker.location || "").trim(),
      JSON.stringify(mediaUrls),
      (body.before_image || "").trim(),
      (body.after_image || "").trim(),
      (body.completion_date || new Date().toISOString().slice(0, 10)).trim()
    );

    const projects = getWorkerPortfolio(worker.id);
    const created = projects.find((p) => p.id === id);
    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
