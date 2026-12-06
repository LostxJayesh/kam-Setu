import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { generateUniqueWorkerCode } from "@/lib/queries";
import {
  createSupabaseAnonClient,
  createSupabaseUserClient,
  isSupabaseEnabled,
  setSupabaseSessionCookies,
} from "@/lib/supabase";
import { handleApiError } from "@/lib/api-utils";
import type { Language, UserRole } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      full_name?: string;
      role?: UserRole;
      phone?: string;
      city?: string;
      customer_type?: string;
      preferred_language?: Language;
    };

    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const fullName = (body.full_name || "").trim();
    const role: UserRole = body.role === "customer" ? "customer" : "worker";
    const phone = (body.phone || "").trim();
    const city = (body.city || "").trim();
    const customerType = (body.customer_type || "Homeowner").trim();
    const lang: Language =
      body.preferred_language === "hi" || body.preferred_language === "mr"
        ? body.preferred_language
        : "en";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }
    if (!fullName || fullName.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }

    if (isSupabaseEnabled()) {
      const anon = createSupabaseAnonClient();
      const { data, error } = await anon.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role,
            phone,
            city,
            customer_type: role === "customer" ? customerType : "",
            preferred_language: lang,
          },
        },
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Could not register account in Supabase." },
          { status: error?.status || 400 }
        );
      }

      if (!data.session) {
        return NextResponse.json(
          {
            requiresEmailConfirmation: true,
            message:
              "Account created! Please check your email inbox to confirm your address before logging in.",
          },
          { status: 201 }
        );
      }

      await setSupabaseSessionCookies(
        data.session.access_token,
        data.session.refresh_token
      );

      const userClient = createSupabaseUserClient(data.session.access_token);
      await userClient.from("users").upsert(
        {
          id: data.user.id,
          email,
          full_name: fullName,
          role,
          phone,
          city,
          customer_type: role === "customer" ? customerType : "",
          status: "active",
          preferred_language: lang,
        },
        { onConflict: "id" }
      );

      let workerCode: string | null = null;
      if (role === "worker") {
        const { data: existingWp } = await userClient
          .from("worker_profiles")
          .select("worker_id")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (existingWp?.worker_id) {
          workerCode = existingWp.worker_id;
        } else {
          workerCode = `worker-${Math.floor(10000 + Math.random() * 89999)}`;
          await userClient.from("worker_profiles").insert({
            user_id: data.user.id,
            worker_id: workerCode,
            profession: "",
            location: city,
            availability: "available",
            verification_status: "not_submitted",
            profile_visibility: "public",
          });
        }
      }

      return NextResponse.json(
        {
          user: {
            id: data.user.id,
            email,
            full_name: fullName,
            role,
            phone,
            city,
            customer_type: role === "customer" ? customerType : "",
            preferred_language: lang,
          },
          workerCode,
        },
        { status: 201 }
      );
    }

    // SQLite fallback
    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, phone, city, customer_type, status, preferred_language)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`
    ).run(
      userId,
      email,
      passwordHash,
      fullName,
      role,
      phone,
      city,
      role === "customer" ? customerType : "",
      lang
    );

    let workerCode: string | null = null;
    if (role === "worker") {
      workerCode = generateUniqueWorkerCode();
      const profileId = `wp-${crypto.randomUUID()}`;
      db.prepare(
        `INSERT INTO worker_profiles (id, user_id, worker_id, profession, location, availability, verification_status, profile_visibility, onboarding_completed)
         VALUES (?, ?, ?, '', ?, 'available', 'not_submitted', 'public', 0)`
      ).run(profileId, userId, workerCode, city);
    }

    await setSessionCookie(userId, role);

    return NextResponse.json(
      {
        user: {
          id: userId,
          email,
          full_name: fullName,
          role,
          phone,
          city,
          customer_type: role === "customer" ? customerType : "",
          preferred_language: lang,
        },
        workerCode,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
