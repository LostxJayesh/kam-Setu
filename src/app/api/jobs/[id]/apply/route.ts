import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification, getJobById, getWorkerByUserId } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import {
  sbCreateNotification,
  sbGetJobById,
  sbGetWorkerByUserId,
} from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["worker"]);
    const { id: jobId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as { application_message?: string };
    const message = (body.application_message || "").trim();

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByUserId(client, user.id);
      if (!worker) {
        return NextResponse.json({ error: "Complete your worker profile before applying." }, { status: 400 });
      }

      const job = await sbGetJobById(client, jobId);
      if (!job || job.status === "draft" || job.status === "closed" || job.status === "completed") {
        return NextResponse.json({ error: "This job is not accepting applications." }, { status: 400 });
      }

      const { data: existing } = await client
        .from("job_applications")
        .select("*")
        .eq("job_id", jobId)
        .eq("worker_id", worker.id)
        .maybeSingle();

      if (existing && existing.status !== "withdrawn") {
        return NextResponse.json({ error: "You have already applied to this job." }, { status: 409 });
      }

      let application = null;
      if (existing && existing.status === "withdrawn") {
        const { data: upd } = await client
          .from("job_applications")
          .update({
            status: "pending",
            application_message: message,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select("*")
          .single();
        application = upd;
      } else {
        const { data: ins, error } = await client
          .from("job_applications")
          .insert({
            job_id: jobId,
            worker_id: worker.id,
            application_message: message,
            status: "pending",
          })
          .select("*")
          .single();
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        application = ins;
      }

      await sbCreateNotification(client, {
        userId: job.customer_id,
        title: "New Job Application",
        message: `${user.full_name} (${worker.profession}) applied for "${job.title}".`,
        type: "application",
        link: "/customer/applications",
      });

      return NextResponse.json({ application }, { status: 201 });
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Complete your worker profile before applying." }, { status: 400 });
    }

    const job = getJobById(jobId);
    if (!job || job.status === "draft" || job.status === "closed" || job.status === "completed") {
      return NextResponse.json({ error: "This job is not accepting applications." }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id, status FROM job_applications WHERE job_id = ? AND worker_id = ?")
      .get(jobId, worker.id) as { id: string; status: string } | undefined;

    if (existing && existing.status !== "withdrawn") {
      return NextResponse.json({ error: "You have already applied to this job." }, { status: 409 });
    }

    let appId: string;
    if (existing && existing.status === "withdrawn") {
      appId = existing.id;
      db.prepare(
        `UPDATE job_applications
         SET status = 'pending', application_message = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(message, appId);
    } else {
      appId = `app-${crypto.randomUUID()}`;
      db.prepare(
        `INSERT INTO job_applications (id, job_id, worker_id, application_message, status)
         VALUES (?, ?, ?, ?, 'pending')`
      ).run(appId, jobId, worker.id, message);
    }

    if (job.status === "published") {
      db.prepare(`UPDATE jobs SET status = 'applications_received', updated_at = datetime('now') WHERE id = ?`).run(
        jobId
      );
    }

    createNotification({
      userId: job.customer_id,
      title: "New Job Application",
      message: `${user.full_name} (${worker.profession}) applied for "${job.title}".`,
      type: "application",
      link: "/customer/applications",
    });

    const application = db.prepare("SELECT * FROM job_applications WHERE id = ?").get(appId);
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
