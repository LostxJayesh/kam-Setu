import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNotification } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbCreateNotification } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);
    const body = (await request.json()) as {
      target_type?: "worker" | "customer" | "job" | "review";
      target_id?: string;
      reason?: string;
      details?: string;
    };

    if (!body.target_type || !body.target_id || !body.reason) {
      return NextResponse.json(
        { error: "Target type, target ID, and reason are required." },
        { status: 400 }
      );
    }

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const { data: created, error } = await client
        .from("reports")
        .insert({
          reporter_id: user.id,
          target_type: body.target_type,
          target_id: body.target_id,
          reason: body.reason.trim(),
          details: (body.details || "").trim(),
          status: "open",
        })
        .select("id")
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      const { data: admins } = await client.from("users").select("id").eq("role", "admin");
      for (const adm of admins || []) {
        await sbCreateNotification(client, {
          userId: adm.id,
          title: "New Safety Report Submitted",
          message: `${user.full_name} reported a ${body.target_type} for "${body.reason}".`,
          type: "report",
          link: "/admin",
        });
      }
      return NextResponse.json({ ok: true, id: created?.id }, { status: 201 });
    }

    const db = getDb();
    const id = `rep-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`
    ).run(id, user.id, body.target_type, body.target_id, body.reason.trim(), (body.details || "").trim());

    const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all() as Array<{ id: string }>;
    for (const adm of admins) {
      createNotification({
        userId: adm.id,
        title: "New Safety Report Submitted",
        message: `${user.full_name} reported a ${body.target_type} for "${body.reason}".`,
        type: "report",
        link: "/admin",
      });
    }

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
