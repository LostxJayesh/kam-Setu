import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  createNotification,
  getHiringEnquiriesForWorker,
  getWorkerByCodeOrId,
  getWorkerByUserId,
} from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import {
  sbCreateNotification,
  sbGetHiringEnquiriesForWorker,
  sbGetWorkerByCodeOrId,
  sbGetWorkerByUserId,
} from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireRole(["worker", "customer"]);

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      if (user.role === "worker") {
        const wp = await sbGetWorkerByUserId(client, user.id);
        const enquiries = wp ? await sbGetHiringEnquiriesForWorker(client, wp.id) : [];
        return NextResponse.json({ enquiries });
      }
      const { data } = await client
        .from("hiring_enquiries")
        .select("*, worker_profiles ( users ( full_name ) )")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      return NextResponse.json({ enquiries: data || [] });
    }

    const db = getDb();
    if (user.role === "worker") {
      const wp = getWorkerByUserId(user.id);
      const enquiries = wp ? getHiringEnquiriesForWorker(wp.id) : [];
      return NextResponse.json({ enquiries });
    }

    const enquiries = db
      .prepare(
        `SELECT he.*, u.full_name as worker_name
         FROM hiring_enquiries he
         JOIN worker_profiles wp ON wp.id = he.worker_id
         JOIN users u ON u.id = wp.user_id
         WHERE he.customer_id = ?
         ORDER BY he.created_at DESC`
      )
      .all(user.id);
    return NextResponse.json({ enquiries });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["customer", "admin"]);
    const body = (await request.json()) as {
      worker_id?: string;
      subject?: string;
      message?: string;
    };

    const workerRef = (body.worker_id || "").trim();
    const subject = (body.subject || "").trim();
    const message = (body.message || "").trim();

    if (!workerRef || !subject || !message) {
      return NextResponse.json(
        { error: "Worker, subject, and message are required." },
        { status: 400 }
      );
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const wp = await sbGetWorkerByCodeOrId(client, workerRef);
      if (!wp) {
        return NextResponse.json({ error: "Worker not found." }, { status: 404 });
      }
      const { data: created, error } = await client
        .from("hiring_enquiries")
        .insert({
          customer_id: user.id,
          worker_id: wp.id,
          subject,
          message,
          status: "new",
        })
        .select("id")
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      await sbCreateNotification(client, {
        userId: wp.user_id,
        title: "New Hiring Enquiry",
        message: `${user.full_name} sent an enquiry: "${subject}"`,
        type: "enquiry",
        link: "/worker",
      });
      return NextResponse.json({ ok: true, id: created?.id }, { status: 201 });
    }

    const wp = getWorkerByCodeOrId(workerRef);
    if (!wp) {
      return NextResponse.json({ error: "Worker not found." }, { status: 404 });
    }

    const db = getDb();
    const id = `enq-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO hiring_enquiries (id, customer_id, worker_id, subject, message, status)
       VALUES (?, ?, ?, ?, ?, 'new')`
    ).run(id, user.id, wp.id, subject, message);

    createNotification({
      userId: wp.user_id,
      title: "New Hiring Enquiry",
      message: `${user.full_name} sent an enquiry: "${subject}"`,
      type: "enquiry",
      link: "/worker",
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireRole(["worker"]);
    const body = (await request.json()) as { id?: string; status?: "replied" | "closed" };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "Enquiry id and status required." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const wp = await sbGetWorkerByUserId(client, user.id);
      if (!wp) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }
      await client
        .from("hiring_enquiries")
        .update({ status: body.status })
        .eq("id", body.id)
        .eq("worker_id", wp.id);
      return NextResponse.json({ ok: true });
    }

    const wp = getWorkerByUserId(user.id);
    if (!wp) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }

    const db = getDb();
    db.prepare(`UPDATE hiring_enquiries SET status = ? WHERE id = ? AND worker_id = ?`).run(
      body.status,
      body.id,
      wp.id
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
