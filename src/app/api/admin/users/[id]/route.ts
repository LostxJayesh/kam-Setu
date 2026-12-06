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
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    const body = (await request.json()) as { status?: "active" | "suspended" };

    if (body.status !== "active" && body.status !== "suspended") {
      return NextResponse.json({ error: "Invalid user status." }, { status: 400 });
    }
    if (id === admin.id) {
      return NextResponse.json({ error: "Cannot suspend your own admin account." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const client =
        createSupabaseServiceClient() || (await getSupabaseRequestClient()).client;
      await client.from("users").update({ status: body.status }).eq("id", id);
      return NextResponse.json({ ok: true, status: body.status });
    }

    const db = getDb();
    db.prepare("UPDATE users SET status = ? WHERE id = ?").run(body.status, id);
    return NextResponse.json({ ok: true, status: body.status });
  } catch (err) {
    return handleApiError(err);
  }
}
