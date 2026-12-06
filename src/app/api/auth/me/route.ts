import { NextResponse } from "next/server";
import { getSessionUser, requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getWorkerByUserId } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbGetWorkerByUserId } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ user: null, workerProfile: null });
    }
    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const workerProfile =
        user.role === "worker" ? await sbGetWorkerByUserId(client, user.id) : null;
      return NextResponse.json({ user, workerProfile });
    }

    const workerProfile = user.role === "worker" ? getWorkerByUserId(user.id) : null;
    return NextResponse.json({ user, workerProfile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);
    const body = (await request.json()) as {
      full_name?: string;
      phone?: string;
      city?: string;
      customer_type?: string;
      preferred_language?: "en" | "hi" | "mr";
    };

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      await client
        .from("users")
        .update({
          full_name: (body.full_name ?? user.full_name).trim(),
          phone: (body.phone ?? user.phone).trim(),
          city: (body.city ?? user.city).trim(),
          customer_type: (body.customer_type ?? user.customer_type).trim(),
          preferred_language: body.preferred_language ?? user.preferred_language,
        })
        .eq("id", user.id);

      const updated = await getSessionUser();
      return NextResponse.json({ user: updated });
    }

    const db = getDb();
    db.prepare(
      `UPDATE users
       SET full_name = ?, phone = ?, city = ?, customer_type = ?, preferred_language = ?
       WHERE id = ?`
    ).run(
      (body.full_name ?? user.full_name).trim(),
      (body.phone ?? user.phone).trim(),
      (body.city ?? user.city).trim(),
      (body.customer_type ?? user.customer_type).trim(),
      body.preferred_language ?? user.preferred_language,
      user.id
    );

    const updated = await getSessionUser();
    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
