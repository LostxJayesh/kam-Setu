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
import type { ApplicationStatus } from "@/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);
    const { id } = await context.params;
    const body = (await request.json()) as { status?: ApplicationStatus };
    const nextStatus = body.status;

    if (!nextStatus) {
      return NextResponse.json({ error: "Status is required." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const { data: appRow } = await client
        .from("job_applications")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (!appRow) {
        return NextResponse.json({ error: "Application not found." }, { status: 404 });
      }

      const job = await sbGetJobById(client, appRow.job_id);
      if (!job) {
        return NextResponse.json({ error: "Associated job not found." }, { status: 404 });
      }

      if (user.role === "worker") {
        const wp = await sbGetWorkerByUserId(client, user.id);
        if (!wp || wp.id !== appRow.worker_id) {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
        if (nextStatus !== "withdrawn") {
          return NextResponse.json({ error: "Workers can only withdraw applications." }, { status: 403 });
        }
      } else if (user.role === "customer") {
        if (job.customer_id !== user.id) {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
        if (!["shortlisted", "accepted", "rejected"].includes(nextStatus)) {
          return NextResponse.json({ error: "Invalid application transition." }, { status: 400 });
        }
      }

      const { data: updated } = await client
        .from("job_applications")
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();

      if (nextStatus === "accepted" && (job.status === "published" || job.status === "applications_received")) {
        await client
          .from("jobs")
          .update({ status: "worker_selected", updated_at: new Date().toISOString() })
          .eq("id", job.id);
      }

      if (user.role !== "worker") {
        const { data: wpRow } = await client
          .from("worker_profiles")
          .select("user_id")
          .eq("id", appRow.worker_id)
          .maybeSingle();
        if (wpRow?.user_id) {
          await sbCreateNotification(client, {
            userId: wpRow.user_id,
            title: `Application ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
            message: `Your application for "${job.title}" was marked as ${nextStatus}.`,
            type: "application_status",
            link: "/worker/applications",
          });
        }
      }

      return NextResponse.json({ application: updated });
    }

    const db = getDb();
    const appRow = db
      .prepare("SELECT * FROM job_applications WHERE id = ?")
      .get(id) as
      | { id: string; job_id: string; worker_id: string; status: ApplicationStatus }
      | undefined;

    if (!appRow) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const job = getJobById(appRow.job_id);
    if (!job) {
      return NextResponse.json({ error: "Associated job not found." }, { status: 404 });
    }

    if (user.role === "worker") {
      const wp = getWorkerByUserId(user.id);
      if (!wp || wp.id !== appRow.worker_id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      if (nextStatus !== "withdrawn") {
        return NextResponse.json({ error: "Workers can only withdraw applications." }, { status: 403 });
      }
    } else if (user.role === "customer") {
      if (job.customer_id !== user.id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      if (!["shortlisted", "accepted", "rejected"].includes(nextStatus)) {
        return NextResponse.json({ error: "Invalid application transition." }, { status: 400 });
      }
    }

    db.prepare(
      `UPDATE job_applications SET status = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextStatus, id);

    if (nextStatus === "accepted" && (job.status === "published" || job.status === "applications_received")) {
      db.prepare(`UPDATE jobs SET status = 'worker_selected', updated_at = datetime('now') WHERE id = ?`).run(
        job.id
      );
    }

    if (user.role !== "worker") {
      const workerUser = db
        .prepare("SELECT user_id FROM worker_profiles WHERE id = ?")
        .get(appRow.worker_id) as { user_id: string } | undefined;
      if (workerUser) {
        createNotification({
          userId: workerUser.user_id,
          title: `Application ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
          message: `Your application for "${job.title}" was marked as ${nextStatus}.`,
          type: "application_status",
          link: "/worker/applications",
        });
      }
    }

    const updated = db.prepare("SELECT * FROM job_applications WHERE id = ?").get(id);
    return NextResponse.json({ application: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
