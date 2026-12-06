import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification, getWorkerByUserId } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbCreateNotification, sbGetWorkerByUserId } from "@/lib/supabase-queries";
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
      const { data } = await client
        .from("verification_requests")
        .select("*")
        .eq("worker_id", worker.id)
        .order("created_at", { ascending: false });
      return NextResponse.json({
        verification_status: worker.verification_status,
        requests: data || [],
      });
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }

    const db = getDb();
    const requests = db
      .prepare(`SELECT * FROM verification_requests WHERE worker_id = ? ORDER BY created_at DESC`)
      .all(worker.id);

    return NextResponse.json({
      verification_status: worker.verification_status,
      requests,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["worker"]);
    const body = (await request.json()) as {
      verification_type?: string;
      document_reference?: string;
      notes?: string;
    };

    const verificationType = (body.verification_type || "").trim();
    const docRef = (body.document_reference || "").trim();
    if (!verificationType || !docRef) {
      return NextResponse.json(
        { error: "Verification type and document reference are required." },
        { status: 400 }
      );
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByUserId(client, user.id);
      if (!worker) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }
      const { data: created, error } = await client
        .from("verification_requests")
        .insert({
          worker_id: worker.id,
          verification_type: verificationType,
          document_reference: docRef,
          notes: (body.notes || "").trim(),
          status: "pending",
        })
        .select("id")
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await client
        .from("worker_profiles")
        .update({ verification_status: "pending", updated_at: new Date().toISOString() })
        .eq("id", worker.id);

      const { data: admins } = await client.from("users").select("id").eq("role", "admin");
      for (const adm of admins || []) {
        await sbCreateNotification(client, {
          userId: adm.id,
          title: "New Worker Verification Request",
          message: `${user.full_name} (${worker.worker_id}) submitted ${verificationType} for review.`,
          type: "verification",
          link: "/admin",
        });
      }

      return NextResponse.json(
        { ok: true, id: created?.id, verification_status: "pending" },
        { status: 201 }
      );
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }

    const db = getDb();
    const id = `vr-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO verification_requests (id, worker_id, verification_type, document_reference, notes, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`
    ).run(id, worker.id, verificationType, docRef, (body.notes || "").trim());

    db.prepare(
      `UPDATE worker_profiles SET verification_status = 'pending', updated_at = datetime('now') WHERE id = ?`
    ).run(worker.id);

    const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all() as Array<{ id: string }>;
    for (const adm of admins) {
      createNotification({
        userId: adm.id,
        title: "New Worker Verification Request",
        message: `${user.full_name} (${worker.worker_id}) submitted ${verificationType} for review.`,
        type: "verification",
        link: "/admin",
      });
    }

    return NextResponse.json({ ok: true, id, verification_status: "pending" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
