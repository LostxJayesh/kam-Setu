import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSupabaseAnonClient, isSupabaseEnabled } from "@/lib/supabase";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please provide a valid email." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
      const anon = createSupabaseAnonClient();
      await anon.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/login`,
      });
      return NextResponse.json({
        ok: true,
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    }

    const db = getDb();
    const found = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    return NextResponse.json({
      ok: true,
      message: found
        ? "Password reset instructions have been prepared for your account."
        : "If an account exists for that email, reset instructions have been sent.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
