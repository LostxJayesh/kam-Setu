import { NextResponse } from "next/server";
import { getSessionUser, setSessionCookie, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  createSupabaseAnonClient,
  isSupabaseEnabled,
  setSupabaseSessionCookies,
} from "@/lib/supabase";
import { handleApiError } from "@/lib/api-utils";
import type { UserRole } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const anon = createSupabaseAnonClient();
      const { data, error } = await anon.auth.signInWithPassword({ email, password });
      if (error || !data.session || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Invalid email or password." },
          { status: 401 }
        );
      }

      await setSupabaseSessionCookies(
        data.session.access_token,
        data.session.refresh_token
      );

      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json(
          { error: "This account is suspended or unavailable." },
          { status: 403 }
        );
      }
      return NextResponse.json({ user });
    }

    const db = getDb();
    const user = db
      .prepare(
        `SELECT id, email, password_hash, full_name, role, phone, city, customer_type, status, preferred_language
         FROM users WHERE email = ?`
      )
      .get(email) as
      | {
          id: string;
          email: string;
          password_hash: string;
          full_name: string;
          role: UserRole;
          phone: string;
          city: string;
          customer_type: string;
          status: string;
          preferred_language: string;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (user.status === "suspended") {
      return NextResponse.json(
        { error: "This account has been suspended. Please contact platform support." },
        { status: 403 }
      );
    }

    await setSessionCookie(user.id, user.role);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        phone: user.phone,
        city: user.city,
        customer_type: user.customer_type,
        preferred_language: user.preferred_language,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
