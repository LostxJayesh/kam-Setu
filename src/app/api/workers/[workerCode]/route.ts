import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getWorkerByCodeOrId, getWorkerPortfolio, getWorkerReviews } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import {
  sbGetWorkerByCodeOrId,
  sbGetWorkerPortfolio,
  sbGetWorkerReviews,
} from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workerCode: string }> }
) {
  try {
    const { workerCode } = await context.params;
    const viewer = await getSessionUser();

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByCodeOrId(client, workerCode, viewer?.id);
      if (!worker) {
        return NextResponse.json({ error: "Worker profile not found or private." }, { status: 404 });
      }
      if (!viewer || viewer.id !== worker.user_id) {
        await client.rpc("increment_worker_views", { p_worker_profile_id: worker.id });
        worker.profile_views += 1;
      }
      const [portfolio, reviews] = await Promise.all([
        sbGetWorkerPortfolio(client, worker.id),
        sbGetWorkerReviews(client, worker.id),
      ]);
      return NextResponse.json({ worker, portfolio, reviews });
    }

    const worker = getWorkerByCodeOrId(workerCode, viewer?.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found or private." }, { status: 404 });
    }

    if (!viewer || viewer.id !== worker.user_id) {
      const db = getDb();
      db.prepare("UPDATE worker_profiles SET profile_views = profile_views + 1 WHERE id = ?").run(
        worker.id
      );
      worker.profile_views += 1;
    }

    const portfolio = getWorkerPortfolio(worker.id);
    const reviews = getWorkerReviews(worker.id);

    return NextResponse.json({ worker, portfolio, reviews });
  } catch (err) {
    return handleApiError(err);
  }
}
