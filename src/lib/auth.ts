import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { Language, User, UserRole } from "@/types";
import { getDb } from "@/lib/db";
import {
  createSupabaseAnonClient,
  createSupabaseUserClient,
  isSupabaseEnabled,
  SB_ACCESS_COOKIE,
  SB_REFRESH_COOKIE,
  setSupabaseSessionCookies,
} from "@/lib/supabase";

const SESSION_COOKIE_NAME = "kaamsetu_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || "kaam-setu-dev-secret-change-in-production";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

interface SessionPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

export function signSessionToken(userId: string, role: UserRole): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.userId || !parsed.role || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, role: UserRole): Promise<void> {
  const token = signSessionToken(userId, role);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
  store.delete(SB_ACCESS_COOKIE);
  store.delete(SB_REFRESH_COOKIE);
}

async function getSupabaseSessionUser(): Promise<User | null> {
  const store = await cookies();
  let accessToken = store.get(SB_ACCESS_COOKIE)?.value || "";
  const refreshToken = store.get(SB_REFRESH_COOKIE)?.value || "";

  if (!accessToken && !refreshToken) return null;

  const anon = createSupabaseAnonClient();
  let authUser = null;

  if (accessToken) {
    const { data, error } = await anon.auth.getUser(accessToken);
    if (!error && data.user) {
      authUser = data.user;
    }
  }

  if (!authUser && refreshToken) {
    const { data, error } = await anon.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (!error && data.session && data.user) {
      accessToken = data.session.access_token;
      authUser = data.user;
      try {
        await setSupabaseSessionCookies(
          data.session.access_token,
          data.session.refresh_token
        );
      } catch {
        // cookies() may be read-only in some Server Component contexts
      }
    }
  }

  if (!authUser || !accessToken) return null;

  const client = createSupabaseUserClient(accessToken);
  const { data: userRow } = await client
    .from("users")
    .select(
      "id, email, full_name, role, phone, city, customer_type, status, preferred_language, created_at"
    )
    .eq("id", authUser.id)
    .maybeSingle();

  if (userRow) {
    const u = userRow as User;
    if (u.status === "suspended") return null;
    return u;
  }

  // Self-healing insert if user registered before Postgres trigger was applied
  const meta = (authUser.user_metadata || {}) as Record<string, string>;
  const role: UserRole =
    meta.role === "customer" ? "customer" : meta.role === "admin" ? "admin" : "worker";
  const preferredLang: Language =
    meta.preferred_language === "hi" || meta.preferred_language === "mr"
      ? meta.preferred_language
      : "en";
  const newUser = {
    id: authUser.id,
    email: authUser.email || "",
    full_name: meta.full_name || authUser.email?.split("@")[0] || "User",
    role,
    phone: meta.phone || "",
    city: meta.city || "",
    customer_type: role === "customer" ? meta.customer_type || "Homeowner" : "",
    status: "active" as const,
    preferred_language: preferredLang,
  };

  await client.from("users").upsert(newUser, { onConflict: "id" });

  if (role === "worker") {
    const workerCode = `worker-${Math.floor(10000 + Math.random() * 89999)}`;
    await client.from("worker_profiles").upsert(
      {
        user_id: authUser.id,
        worker_id: workerCode,
        profession: "",
        location: newUser.city,
        availability: "available",
        verification_status: "not_submitted",
        profile_visibility: "public",
      },
      { onConflict: "user_id" }
    );
  }

  return { ...newUser, created_at: new Date().toISOString() };
}

export async function getSessionUser(): Promise<User | null> {
  if (isSupabaseEnabled()) {
    try {
      return await getSupabaseSessionUser();
    } catch {
      return null;
    }
  }

  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, full_name, role, phone, city, customer_type, status, preferred_language, created_at
       FROM users WHERE id = ?`
    )
    .get(payload.userId) as User | undefined;

  if (!row || row.status === "suspended") return null;
  return row;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<User> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  if (!allowedRoles.includes(user.role)) {
    throw new AuthError("Forbidden: insufficient permissions", 403);
  }
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
