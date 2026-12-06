import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  getApplicationsForCustomer,
  getApplicationsForWorker,
  getWorkerByUserId,
} from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import {
  sbGetApplicationsForCustomer,
  sbGetApplicationsForWorker,
  sbGetWorkerByUserId,
} from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      if (user.role === "worker") {
        const worker = await sbGetWorkerByUserId(client, user.id);
        const applications = worker ? await sbGetApplicationsForWorker(client, worker.id) : [];
        return NextResponse.json({ applications });
      }
      const applications = await sbGetApplicationsForCustomer(client, user.id);
      return NextResponse.json({ applications });
    }

    if (user.role === "worker") {
      const worker = getWorkerByUserId(user.id);
      const applications = worker ? getApplicationsForWorker(worker.id) : [];
      return NextResponse.json({ applications });
    }
    const applications = getApplicationsForCustomer(user.id);
    return NextResponse.json({ applications });
  } catch (err) {
    return handleApiError(err);
  }
}
