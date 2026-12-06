import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  createSupabaseServiceClient,
  getSupabaseRequestClient,
  isSupabaseEnabled,
} from "@/lib/supabase";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    const body = (await request.json()) as { status?: "published" | "closed" };
    if (body.status !== "published" && body.status !== "closed") {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const client =
        createSupabaseServiceClient() || (await getSupabaseRequestClient()).client;
      await client
        .from("jobs")
        .update({ status: body.status, updated_at: new Date().toISOString() })
        .eq("id", id);
      return NextResponse.json({ ok: true });
    }

    const db = getDb();
    db.prepare("UPDATE jobs SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      body.status,
      id
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
