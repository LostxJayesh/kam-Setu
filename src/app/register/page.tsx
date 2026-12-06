"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Hammer, Loader2, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { CUSTOMER_TYPES, INDIAN_CITIES } from "@/lib/constants";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshAuth, language } = useApp();

  const initialRole = params.get("role") === "customer" ? "customer" : "worker";
  const [role, setRole] = useState<"worker" | "customer">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Pune");
  const [customerType, setCustomerType] = useState<string>(CUSTOMER_TYPES[0]);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmMsg, setConfirmMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setConfirmMsg("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          city,
          role,
          customer_type: customerType,
          password,
          preferred_language: language,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        requiresEmailConfirmation?: boolean;
        message?: string;
      };
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      if (data.requiresEmailConfirmation) {
        setConfirmMsg(
          data.message ||
            "Account created! Please check your email inbox to confirm before logging in."
        );
        return;
      }
      await refreshAuth();
      router.push(role === "worker" ? "/worker/onboarding" : "/customer");
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Create your KAAM-SETU account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose your role to get started in under 2 minutes
        </p>

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole("worker")}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-4 text-center transition ${
              role === "worker"
                ? "border-blue-700 bg-blue-50 text-blue-900"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Hammer className="h-6 w-6 text-blue-700" />
            <span className="text-sm font-bold">I am a Worker</span>
            <span className="text-xs text-slate-500">Build portfolio & QR ID</span>
          </button>

          <button
            type="button"
            onClick={() => setRole("customer")}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-4 text-center transition ${
              role === "customer"
                ? "border-blue-700 bg-blue-50 text-blue-900"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Briefcase className="h-6 w-6 text-blue-700" />
            <span className="text-sm font-bold">I am a Customer</span>
            <span className="text-xs text-slate-500">Hire workers & post jobs</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-sm font-semibold text-slate-700">
              Full Name *
            </label>
            <input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rahul Deshmukh"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="regPhone" className="block text-sm font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                id="regPhone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="regCity" className="block text-sm font-semibold text-slate-700">
                City / Location *
              </label>
              <input
                id="regCity"
                list="cities-list"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
              />
              <datalist id="cities-list">
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          {role === "customer" && (
            <div>
              <label htmlFor="custType" className="block text-sm font-semibold text-slate-700">
                Customer Type
              </label>
              <select
                id="custType"
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
              >
                {CUSTOMER_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="regEmail" className="block text-sm font-semibold text-slate-700">
              Email Address *
            </label>
            <input
              id="regEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="regPassword" className="block text-sm font-semibold text-slate-700">
              Password (min 6 characters) *
            </label>
            <input
              id="regPassword"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a secure password"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          {confirmMsg && (
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              {confirmMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {role === "worker" ? "Continue to Worker Onboarding" : "Create Customer Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-blue-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
