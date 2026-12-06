import { NextResponse } from "next/server";
import { getSessionUser, requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  createNotification,
  getApplicationsForJob,
  getJobById,
  getWorkerByUserId,
} from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import {
  sbCreateNotification,
  sbGetApplicationsForJob,
  sbGetJobById,
  sbGetWorkerByUserId,
} from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";
import type { JobStatus } from "@/types";

const VALID_JOB_STATUSES: JobStatus[] = [
  "draft",
  "published",
  "applications_received",
  "worker_selected",
  "in_progress",
  "completed",
  "closed",
];

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const job = await sbGetJobById(client, id);
      if (!job) {
        return NextResponse.json({ error: "Job not found." }, { status: 404 });
      }
      if (job.status === "draft" && (!user || (user.id !== job.customer_id && user.role !== "admin"))) {
        return NextResponse.json({ error: "Job not found." }, { status: 404 });
      }

      let applications = undefined;
      let myApplication = null;

      if (user && (user.id === job.customer_id || user.role === "admin")) {
        applications = await sbGetApplicationsForJob(client, job.id);
      } else if (user && user.role === "worker") {
        const wp = await sbGetWorkerByUserId(client, user.id);
        if (wp) {
          const { data } = await client
            .from("job_applications")
            .select("*")
            .eq("job_id", job.id)
            .eq("worker_id", wp.id)
            .maybeSingle();
          myApplication = data || null;
        }
      }
      return NextResponse.json({ job, applications, myApplication });
    }

    const job = getJobById(id);
    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    if (job.status === "draft" && (!user || (user.id !== job.customer_id && user.role !== "admin"))) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    let applications = undefined;
    let myApplication = null;

    if (user && (user.id === job.customer_id || user.role === "admin")) {
      applications = getApplicationsForJob(job.id);
    } else if (user && user.role === "worker") {
      const wp = getWorkerByUserId(user.id);
      if (wp) {
        const db = getDb();
        myApplication =
          db
            .prepare("SELECT * FROM job_applications WHERE job_id = ? AND worker_id = ?")
            .get(job.id, wp.id) || null;
      }
    }

    return NextResponse.json({ job, applications, myApplication });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["customer", "admin"]);
    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: JobStatus;
      title?: string;
      description?: string;
      location?: string;
    };

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const job = await sbGetJobById(client, id);
      if (!job) {
        return NextResponse.json({ error: "Job not found." }, { status: 404 });
      }
      if (user.role !== "admin" && job.customer_id !== user.id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      const nextStatus = body.status || job.status;
      if (!VALID_JOB_STATUSES.includes(nextStatus)) {
        return NextResponse.json({ error: "Invalid job status." }, { status: 400 });
      }

      await client
        .from("jobs")
        .update({
          status: nextStatus,
          title: (body.title ?? job.title).trim(),
          description: (body.description ?? job.description).trim(),
          location: (body.location ?? job.location).trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (nextStatus === "completed") {
        const { data: accepted } = await client
          .from("job_applications")
          .select("worker_profiles ( user_id )")
          .eq("job_id", id)
          .eq("status", "accepted");

        for (const row of (accepted || []) as Array<{ worker_profiles?: { user_id?: string } }>) {
          const uid = row.worker_profiles?.user_id;
          if (uid) {
            await sbCreateNotification(client, {
              userId: uid,
              title: "Job Marked Completed",
              message: `"${job.title}" has been marked completed by ${job.customer_name || "Customer"}.`,
              type: "job_status",
              link: `/jobs/${id}`,
            });
          }
        }
      }

      return NextResponse.json({ job: await sbGetJobById(client, id) });
    }

    const job = getJobById(id);
    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }
    if (user.role !== "admin" && job.customer_id !== user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const nextStatus = body.status || job.status;
    if (!VALID_JOB_STATUSES.includes(nextStatus)) {
      return NextResponse.json({ error: "Invalid job status." }, { status: 400 });
    }

    const db = getDb();
    db.prepare(
      `UPDATE jobs
       SET status = ?, title = ?, description = ?, location = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextStatus,
      (body.title ?? job.title).trim(),
      (body.description ?? job.description).trim(),
      (body.location ?? job.location).trim(),
      id
    );

    if (nextStatus === "completed") {
      const accepted = db
        .prepare(
          `SELECT wp.user_id FROM job_applications ja
           JOIN worker_profiles wp ON wp.id = ja.worker_id
           WHERE ja.job_id = ? AND ja.status = 'accepted'`
        )
        .all(id) as Array<{ user_id: string }>;

      for (const w of accepted) {
        createNotification({
          userId: w.user_id,
          title: "Job Marked Completed",
          message: `"${job.title}" has been marked completed by ${job.customer_name || "Customer"}.`,
          type: "job_status",
          link: `/jobs/${id}`,
        });
      }
    }

    return NextResponse.json({ job: getJobById(id) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["customer", "admin"]);
    const { id } = await context.params;

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const job = await sbGetJobById(client, id);
      if (!job) {
        return NextResponse.json({ error: "Job not found." }, { status: 404 });
      }
      if (user.role !== "admin" && job.customer_id !== user.id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      await client.from("jobs").delete().eq("id", id);
      return NextResponse.json({ ok: true });
    }

    const job = getJobById(id);
    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }
    if (user.role !== "admin" && job.customer_id !== user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const db = getDb();
    db.prepare("DELETE FROM jobs WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
