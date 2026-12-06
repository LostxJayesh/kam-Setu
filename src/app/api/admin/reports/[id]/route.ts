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
    const body = (await request.json()) as { status?: "resolved" | "dismissed" };
    if (body.status !== "resolved" && body.status !== "dismissed") {
      return NextResponse.json({ error: "Invalid report status." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const client =
        createSupabaseServiceClient() || (await getSupabaseRequestClient()).client;
      await client
        .from("reports")
        .update({ status: body.status, resolved_by: admin.id })
        .eq("id", id);
      return NextResponse.json({ ok: true });
    }

    const db = getDb();
    db.prepare("UPDATE reports SET status = ?, resolved_by = ? WHERE id = ?").run(
      body.status,
      admin.id,
      id
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
