import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const SB_ACCESS_COOKIE = "ks_sb_access";
export const SB_REFRESH_COOKIE = "ks_sb_refresh";

function cleanEnv(val: string | undefined): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

export function isSupabaseEnabled(): boolean {
  if (cleanEnv(process.env.KAAMSETU_USE_SQLITE) === "true" && process.env.VERCEL !== "1") {
    return false;
  }
  return Boolean(
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

function getSupabaseUrl(): string {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured");
  return url;
}

function getSupabaseAnonKey(): string {
  const key = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured");
  return key;
}

export function createSupabaseAnonClient(): SupabaseClient {
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function createSupabaseUserClient(accessToken: string): SupabaseClient {
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export function createSupabaseServiceClient(): SupabaseClient | null {
  const serviceKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!serviceKey) return null;
  return createClient(getSupabaseUrl(), serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function setSupabaseSessionCookies(
  accessToken: string,
  refreshToken: string
): Promise<void> {
  const store = await cookies();
  const secure = process.env.NODE_ENV === "production";
  store.set(SB_ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  store.set(SB_REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSupabaseSessionCookies(): Promise<void> {
  const store = await cookies();
  store.delete(SB_ACCESS_COOKIE);
  store.delete(SB_REFRESH_COOKIE);
}

export async function getSupabaseRequestClient(): Promise<{
  client: SupabaseClient;
  accessToken: string | null;
}> {
  const store = await cookies();
  const access = store.get(SB_ACCESS_COOKIE)?.value || null;
  if (!access) {
    return { client: createSupabaseAnonClient(), accessToken: null };
  }
  return { client: createSupabaseUserClient(access), accessToken: access };
}
