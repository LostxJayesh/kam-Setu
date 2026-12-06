import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification } from "@/lib/queries";
import {
  createSupabaseServiceClient,
  getSupabaseRequestClient,
  isSupabaseEnabled,
} from "@/lib/supabase";
import { sbCreateNotification } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: "verified" | "rejected";
      review_notes?: string;
    };

    if (body.status !== "verified" && body.status !== "rejected") {
      return NextResponse.json({ error: "Status must be verified or rejected." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const client =
        createSupabaseServiceClient() || (await getSupabaseRequestClient()).client;
      const { data: vr } = await client
        .from("verification_requests")
        .select("id, worker_id")
        .eq("id", id)
        .maybeSingle();

      if (!vr) {
        return NextResponse.json({ error: "Verification request not found." }, { status: 404 });
      }

      await client
        .from("verification_requests")
        .update({
          status: body.status,
          reviewed_by: admin.id,
          review_notes: (body.review_notes || "").trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      await client
        .from("worker_profiles")
        .update({ verification_status: body.status, updated_at: new Date().toISOString() })
        .eq("id", vr.worker_id);

      const { data: wp } = await client
        .from("worker_profiles")
        .select("user_id, worker_id")
        .eq("id", vr.worker_id)
        .maybeSingle();

      if (wp?.user_id) {
        await sbCreateNotification(client, {
          userId: wp.user_id,
          title:
            body.status === "verified"
              ? "Digital Worker Identity Verified!"
              : "Verification Needs Attention",
          message:
            body.status === "verified"
              ? `Your profile (${wp.worker_id}) is now verified with the KAAM-SETU trust badge.`
              : `Your verification request was rejected. ${body.review_notes || "Please resubmit valid document details."}`,
          type: "verification",
          link: "/worker/qr",
        });
      }

      return NextResponse.json({ ok: true, status: body.status });
    }

    const db = getDb();
    const vr = db
      .prepare("SELECT * FROM verification_requests WHERE id = ?")
      .get(id) as { id: string; worker_id: string } | undefined;

    if (!vr) {
      return NextResponse.json({ error: "Verification request not found." }, { status: 404 });
    }

    db.prepare(
      `UPDATE verification_requests
       SET status = ?, reviewed_by = ?, review_notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(body.status, admin.id, (body.review_notes || "").trim(), id);

    db.prepare(
      `UPDATE worker_profiles
       SET verification_status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(body.status, vr.worker_id);

    const workerUser = db
      .prepare("SELECT user_id, worker_id FROM worker_profiles WHERE id = ?")
      .get(vr.worker_id) as { user_id: string; worker_id: string } | undefined;

    if (workerUser) {
      createNotification({
        userId: workerUser.user_id,
        title:
          body.status === "verified"
            ? "Digital Worker Identity Verified!"
            : "Verification Needs Attention",
        message:
          body.status === "verified"
            ? `Your profile (${workerUser.worker_id}) is now verified with the KAAM-SETU trust badge.`
            : `Your verification request was rejected. ${body.review_notes || "Please resubmit valid document details."}`,
        type: "verification",
        link: "/worker/qr",
      });
    }

    return NextResponse.json({ ok: true, status: body.status });
  } catch (err) {
    return handleApiError(err);
  }
}
