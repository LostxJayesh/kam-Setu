import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSupabaseAnonClient, isSupabaseEnabled } from "@/lib/supabase";

export async function GET() {
  try {
    if (isSupabaseEnabled()) {
      const client = createSupabaseAnonClient();
      const { count, error } = await client
        .from("worker_profiles")
        .select("id", { count: "exact", head: true });
      return NextResponse.json({
        status: error ? "degraded" : "ok",
        app: "kaam-setu",
        backend: "supabase",
        supabaseConnected: !error,
        workerCount: count ?? 0,
        error: error ? error.message : undefined,
      });
    }

    if (process.env.VERCEL === "1") {
      return NextResponse.json(
        {
          status: "misconfigured",
          app: "kaam-setu",
          backend: "none",
          supabaseConnected: false,
          error:
            "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel Environment Variables.",
        },
        { status: 500 }
      );
    }

    const db = getDb();
    const usersCount = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
    return NextResponse.json({
      status: "ok",
      app: "kaam-setu",
      backend: "sqlite",
      usersCount,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        app: "kaam-setu",
        error: err instanceof Error ? err.message : "Health check failed",
      },
      { status: 500 }
    );
  }
}
