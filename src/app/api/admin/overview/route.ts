import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getAdminOverview } from "@/lib/queries";
import {
  createSupabaseServiceClient,
  getSupabaseRequestClient,
  isSupabaseEnabled,
} from "@/lib/supabase";
import { sbGetAdminOverview } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireRole(["admin"]);
    if (isSupabaseEnabled()) {
      const client =
        createSupabaseServiceClient() || (await getSupabaseRequestClient()).client;
      const overview = await sbGetAdminOverview(client);
      return NextResponse.json(overview);
    }

    const overview = getAdminOverview();
    return NextResponse.json(overview);
  } catch (err) {
    return handleApiError(err);
  }
}
