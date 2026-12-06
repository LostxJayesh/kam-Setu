"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshAuth } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submitLogin = async (targetEmail: string, targetPass: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPass }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { role: "worker" | "customer" | "admin" };
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Login failed.");
        return;
      }
      await refreshAuth();
      if (data.user.role === "admin") router.push("/admin");
      else if (data.user.role === "customer") router.push("/customer");
      else router.push("/worker");
    } catch {
      setError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Sign in to KAAM-SETU</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access your worker portfolio, customer jobs, or admin panel
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitLogin(email, password);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahul@kaamsetu.in"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs font-semibold text-blue-700">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Login
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-900">
            Quick Demo Sign-In
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => void submitLogin("rahul@kaamsetu.in", "Worker@123")}
              className="rounded-xl bg-white border border-blue-200 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-blue-50"
            >
              Worker Demo — Rahul Deshmukh (Electrician, Pune)
            </button>
            <button
              type="button"
              onClick={() => void submitLogin("priya@kaamsetu.in", "Customer@123")}
              className="rounded-xl bg-white border border-blue-200 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-blue-50"
            >
              Customer Demo — Priya Sharma (Homeowner, Pune)
            </button>
            <button
              type="button"
              onClick={() => void submitLogin("admin@kaamsetu.in", "Admin@123")}
              className="rounded-xl bg-white border border-blue-200 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-blue-50"
            >
              Admin Demo — Platform Administrator
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to KAAM-SETU?{" "}
          <Link href="/register" className="font-bold text-blue-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
