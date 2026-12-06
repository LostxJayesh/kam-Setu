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
    const body = (await request.json()) as { moderation_status?: "approved" | "hidden" };
    if (body.moderation_status !== "approved" && body.moderation_status !== "hidden") {
      return NextResponse.json({ error: "Invalid moderation status." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const client =
        createSupabaseServiceClient() || (await getSupabaseRequestClient()).client;
      await client
        .from("reviews")
        .update({ moderation_status: body.moderation_status })
        .eq("id", id);
      return NextResponse.json({ ok: true });
    }

    const db = getDb();
    db.prepare("UPDATE reviews SET moderation_status = ? WHERE id = ?").run(
      body.moderation_status,
      id
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
