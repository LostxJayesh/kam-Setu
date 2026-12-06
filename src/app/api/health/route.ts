import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSupabaseAnonClient, isSupabaseEnabled } from "@/lib/supabase";

export async function GET() {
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

  const db = getDb();
  const usersCount = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
  return NextResponse.json({
    status: "ok",
    app: "kaam-setu",
    backend: "sqlite",
    usersCount,
  });
}
