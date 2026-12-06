import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getWorkerByUserId } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbGetWorkerByUserId } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["worker"]);
    const { id } = await context.params;

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByUserId(client, user.id);
      if (!worker) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }
      const { error } = await client
        .from("portfolio_projects")
        .delete()
        .eq("id", id)
        .eq("worker_id", worker.id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }

    const db = getDb();
    const res = db
      .prepare("DELETE FROM portfolio_projects WHERE id = ? AND worker_id = ?")
      .run(id, worker.id);

    if (res.changes === 0) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
