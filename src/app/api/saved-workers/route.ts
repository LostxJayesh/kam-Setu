import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getWorkerByCodeOrId } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbGetWorkerByCodeOrId } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";
import type { WorkerProfile } from "@/types";

export async function GET() {
  try {
    const user = await requireRole(["customer", "admin"]);

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const { data } = await client
        .from("saved_workers")
        .select("worker_id")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });

      const workers: WorkerProfile[] = [];
      for (const r of (data || []) as Array<{ worker_id: string }>) {
        const wp = await sbGetWorkerByCodeOrId(client, r.worker_id);
        if (wp) workers.push(wp);
      }
      return NextResponse.json({ workers });
    }

    const db = getDb();
    const rows = db
      .prepare("SELECT worker_id FROM saved_workers WHERE customer_id = ? ORDER BY created_at DESC")
      .all(user.id) as Array<{ worker_id: string }>;

    const workers: WorkerProfile[] = [];
    for (const r of rows) {
      const wp = getWorkerByCodeOrId(r.worker_id);
      if (wp) workers.push(wp);
    }

    return NextResponse.json({ workers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["customer", "admin"]);
    const body = (await request.json()) as { worker_id?: string };
    const workerId = (body.worker_id || "").trim();
    if (!workerId) {
      return NextResponse.json({ error: "worker_id is required." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const wp = await sbGetWorkerByCodeOrId(client, workerId);
      if (!wp) {
        return NextResponse.json({ error: "Worker not found." }, { status: 404 });
      }
      await client
        .from("saved_workers")
        .upsert({ customer_id: user.id, worker_id: wp.id }, { onConflict: "customer_id,worker_id" });
      return NextResponse.json({ ok: true, saved: true });
    }

    const wp = getWorkerByCodeOrId(workerId);
    if (!wp) {
      return NextResponse.json({ error: "Worker not found." }, { status: 404 });
    }

    const db = getDb();
    db.prepare(
      `INSERT OR IGNORE INTO saved_workers (id, customer_id, worker_id) VALUES (?, ?, ?)`
    ).run(`sw-${crypto.randomUUID()}`, user.id, wp.id);

    return NextResponse.json({ ok: true, saved: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireRole(["customer", "admin"]);
    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get("worker_id") || "";

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      await client
        .from("saved_workers")
        .delete()
        .eq("customer_id", user.id)
        .eq("worker_id", workerId);
      return NextResponse.json({ ok: true, saved: false });
    }

    const db = getDb();
    db.prepare("DELETE FROM saved_workers WHERE customer_id = ? AND worker_id = ?").run(
      user.id,
      workerId
    );
    return NextResponse.json({ ok: true, saved: false });
  } catch (err) {
    return handleApiError(err);
  }
}
