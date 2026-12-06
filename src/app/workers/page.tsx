"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Loader2, Search, ShieldCheck } from "lucide-react";
import { WorkerCard } from "@/components/WorkerCard";
import { AiMatcher } from "@/components/AiMatcher";
import { useApp } from "@/components/AppProvider";
import { INDIAN_CITIES, PROFESSIONS } from "@/lib/constants";
import type { WorkerProfile } from "@/types";

function WorkersDirectoryContent() {
  const params = useSearchParams();
  const { user } = useApp();

  const [q, setQ] = useState(params.get("q") || "");
  const [profession, setProfession] = useState(params.get("profession") || "all");
  const [location, setLocation] = useState(params.get("location") || "");
  const [minExperience, setMinExperience] = useState("0");
  const [availability, setAvailability] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<"relevant" | "experience" | "rating" | "recent">("relevant");

  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (profession !== "all") sp.set("profession", profession);
    if (location.trim()) sp.set("location", location.trim());
    if (Number(minExperience) > 0) sp.set("minExperience", minExperience);
    if (availability !== "all") sp.set("availability", availability);
    if (verifiedOnly) sp.set("verifiedOnly", "true");
    sp.set("sort", sort);

    try {
      const res = await fetch(`/api/workers?${sp.toString()}`);
      const data = (await res.json()) as { workers?: WorkerProfile[] };
      setWorkers(data.workers || []);
    } finally {
      setLoading(false);
    }
  }, [q, profession, location, minExperience, availability, verifiedOnly, sort]);

  useEffect(() => {
    void loadWorkers();
  }, [loadWorkers]);

  useEffect(() => {
    if (user?.role === "customer") {
      fetch("/api/saved-workers")
        .then((r) => r.json())
        .then((d: { workers?: WorkerProfile[] }) => {
          setSavedIds(new Set((d.workers || []).map((w) => w.id)));
        })
        .catch(() => {});
    }
  }, [user]);

  const toggleSave = async (workerId: string) => {
    if (!user || user.role !== "customer") return;
    const isCurrentlySaved = savedIds.has(workerId);
    if (isCurrentlySaved) {
      await fetch(`/api/saved-workers?worker_id=${encodeURIComponent(workerId)}`, {
        method: "DELETE",
      });
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(workerId);
        return next;
      });
    } else {
      await fetch("/api/saved-workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worker_id: workerId }),
      });
      setSavedIds((prev) => new Set(prev).add(workerId));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Find Skilled Workers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search by profession, skills, city, experience, and verification status
        </p>
      </div>

      {/* Filters Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, skill, or Worker ID"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by profession"
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700"
          >
            <option value="all">All Professions</option>
            {PROFESSIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <div>
            <input
              list="filter-cities"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or area (e.g. Pune)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
            <datalist id="filter-cities">
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <select
            aria-label="Sort workers"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "relevant" | "experience" | "rating" | "recent")
            }
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700"
          >
            <option value="relevant">Sort: Most Relevant</option>
            <option value="experience">Sort: Experience (High-Low)</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="recent">Sort: Recently Active</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-sm">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <label className="text-xs font-semibold text-slate-600">Min Experience:</label>
            <select
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold"
            >
              <option value="0">Any</option>
              <option value="2">2+ years</option>
              <option value="5">5+ years</option>
              <option value="10">10+ years</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Availability:</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold"
            >
              <option value="all">All</option>
              <option value="available">Available Now</option>
              <option value="busy">Busy</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Verified Workers Only
          </label>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500 gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
          <span>Finding workers...</span>
        </div>
      ) : workers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-800">No workers match these filters</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your city or profession filter to explore all registered workers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((w) => (
            <WorkerCard
              key={w.id}
              worker={w}
              isSaved={savedIds.has(w.id)}
              onToggleSave={user?.role === "customer" ? toggleSave : undefined}
            />
          ))}
        </div>
      )}

      <AiMatcher />
    </div>
  );
}

export default function WorkersPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading...</div>}>
      <WorkersDirectoryContent />
    </Suspense>
  );
}
