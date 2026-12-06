import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";

export async function POST() {
  if (isSupabaseEnabled()) {
    try {
      const { client, accessToken } = await getSupabaseRequestClient();
      if (accessToken) {
        await client.auth.signOut();
      }
    } catch {
      // ignore signOut failure
    }
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
