import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification, getWorkerByCodeOrId, getWorkerReviews } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import {
  sbCreateNotification,
  sbGetWorkerByCodeOrId,
  sbGetWorkerReviews,
} from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get("worker_id") || "";
    if (!workerId) {
      return NextResponse.json({ error: "worker_id is required." }, { status: 400 });
    }
    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const reviews = await sbGetWorkerReviews(client, workerId);
      return NextResponse.json({ reviews });
    }
    const reviews = getWorkerReviews(workerId);
    return NextResponse.json({ reviews });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["customer"]);
    const body = (await request.json()) as {
      worker_id?: string;
      job_id?: string;
      rating?: number;
      review_text?: string;
    };

    const workerRef = (body.worker_id || "").trim();
    const jobId = (body.job_id || "").trim();
    const rating = Number(body.rating);
    const reviewText = (body.review_text || "").trim();

    if (!workerRef || !jobId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Worker, completed job, and rating (1-5) are required." },
        { status: 400 }
      );
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const wp = await sbGetWorkerByCodeOrId(client, workerRef);
      if (!wp) {
        return NextResponse.json({ error: "Worker not found." }, { status: 404 });
      }

      const { data: job } = await client
        .from("jobs")
        .select("id, title, status, customer_id")
        .eq("id", jobId)
        .eq("customer_id", user.id)
        .eq("status", "completed")
        .maybeSingle();

      const { data: acceptedApp } = job
        ? await client
            .from("job_applications")
            .select("id")
            .eq("job_id", jobId)
            .eq("worker_id", wp.id)
            .eq("status", "accepted")
            .maybeSingle()
        : { data: null };

      if (!job || !acceptedApp) {
        return NextResponse.json(
          {
            error:
              "Feedback can only be submitted for a completed job where this worker was selected.",
          },
          { status: 403 }
        );
      }

      const { data: created, error } = await client
        .from("reviews")
        .insert({
          customer_id: user.id,
          worker_id: wp.id,
          job_id: jobId,
          rating,
          review_text: reviewText,
          moderation_status: "approved",
        })
        .select("id")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await sbCreateNotification(client, {
        userId: wp.user_id,
        title: "New Customer Review",
        message: `${user.full_name} left a ${rating}-star review for "${job.title}".`,
        type: "review",
        link: `/workers/${wp.worker_id}`,
      });

      return NextResponse.json({ ok: true, id: created?.id }, { status: 201 });
    }

    const wp = getWorkerByCodeOrId(workerRef);
    if (!wp) {
      return NextResponse.json({ error: "Worker not found." }, { status: 404 });
    }

    const db = getDb();
    const completedMatch = db
      .prepare(
        `SELECT j.id, j.title
         FROM jobs j
         JOIN job_applications ja ON ja.job_id = j.id
         WHERE j.id = ?
           AND j.customer_id = ?
           AND j.status = 'completed'
           AND ja.worker_id = ?
           AND ja.status = 'accepted'`
      )
      .get(jobId, user.id, wp.id) as { id: string; title: string } | undefined;

    if (!completedMatch) {
      return NextResponse.json(
        {
          error:
            "Feedback can only be submitted for a completed job where this worker was selected.",
        },
        { status: 403 }
      );
    }

    const existing = db
      .prepare("SELECT id FROM reviews WHERE customer_id = ? AND job_id = ? AND worker_id = ?")
      .get(user.id, jobId, wp.id);

    if (existing) {
      return NextResponse.json(
        { error: "You have already submitted a review for this completed job." },
        { status: 409 }
      );
    }

    const id = `rev-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO reviews (id, customer_id, worker_id, job_id, rating, review_text, moderation_status)
       VALUES (?, ?, ?, ?, ?, ?, 'approved')`
    ).run(id, user.id, wp.id, jobId, rating, reviewText);

    createNotification({
      userId: wp.user_id,
      title: "New Customer Review",
      message: `${user.full_name} left a ${rating}-star review for "${completedMatch.title}".`,
      type: "review",
      link: `/workers/${wp.worker_id}`,
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
