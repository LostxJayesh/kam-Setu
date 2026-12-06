import { NextResponse } from "next/server";
import { listPublicWorkers } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbListPublicWorkers } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filters = {
      q: searchParams.get("q") || undefined,
      profession: searchParams.get("profession") || undefined,
      skill: searchParams.get("skill") || undefined,
      location: searchParams.get("location") || undefined,
      minExperience: searchParams.get("minExperience")
        ? Number(searchParams.get("minExperience"))
        : undefined,
      availability: searchParams.get("availability") || undefined,
      verifiedOnly: searchParams.get("verifiedOnly") === "true",
      minRating: searchParams.get("minRating")
        ? Number(searchParams.get("minRating"))
        : undefined,
      sort:
        (searchParams.get("sort") as "relevant" | "experience" | "rating" | "recent") ||
        "relevant",
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined,
    };

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const workers = await sbListPublicWorkers(client, filters);
      return NextResponse.json({ workers });
    }

    const workers = listPublicWorkers(filters);
    return NextResponse.json({ workers });
  } catch (err) {
    return handleApiError(err);
  }
}
