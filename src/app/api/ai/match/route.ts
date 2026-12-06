import { NextResponse } from "next/server";
import { extractMatchCriteria, rankWorkersForCriteria } from "@/lib/ai";
import { listPublicWorkers } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbListPublicWorkers } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { query?: string };
    const query = (body.query || "").trim();
    if (!query || query.length < 3) {
      return NextResponse.json(
        { error: "Please describe the worker or task you need." },
        { status: 400 }
      );
    }

    const criteria = await extractMatchCriteria(query);
    const workers = isSupabaseEnabled()
      ? await sbListPublicWorkers((await getSupabaseRequestClient()).client, {})
      : listPublicWorkers({});
    const matches = rankWorkersForCriteria(workers, criteria);

    return NextResponse.json({ criteria, matches });
  } catch (err) {
    return handleApiError(err);
  }
}
