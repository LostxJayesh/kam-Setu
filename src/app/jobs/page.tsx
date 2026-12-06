"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Loader2, MapPin, Search, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { JobStatusBadge } from "@/components/Badges";
import { PROFESSIONS } from "@/lib/constants";
import type { Job } from "@/types";

export default function JobsPage() {
  const { user, workerProfile } = useApp();
  const [q, setQ] = useState("");
  const [profession, setProfession] = useState("all");
  const [location, setLocation] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (profession !== "all") sp.set("profession", profession);
    if (location.trim()) sp.set("location", location.trim());

    try {
      const res = await fetch(`/api/jobs?${sp.toString()}`);
      const data = (await res.json()) as { jobs?: Job[] };
      setJobs(data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, [q, profession, location]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const isRecommendedForWorker = (job: Job): boolean => {
    if (!workerProfile) return false;
    const profMatch =
      workerProfile.profession.toLowerCase() === job.profession.toLowerCase();
    const locMatch =
      workerProfile.location &&
      job.location.toLowerCase().includes(workerProfile.location.split(",")[0].toLowerCase());
    return profMatch || Boolean(locMatch);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Available Jobs</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse verified local job requirements and apply directly
          </p>
        </div>

        {user?.role === "customer" && (
          <Link
            href="/customer/post-job"
            className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            + Post a Job
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search job title or skill..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"
          />
        </div>
        <select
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
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Filter by city or area..."
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-700" /> Loading jobs...
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No active jobs match your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {jobs.map((job) => {
            const recommended = isRecommendedForWorker(job);
            return (
              <div
                key={job.id}
                className={`rounded-2xl border bg-white p-6 shadow-sm flex flex-col justify-between ${
                  recommended ? "border-blue-300 ring-1 ring-blue-100" : "border-slate-200"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                        {job.profession}
                      </span>
                      <JobStatusBadge status={job.status} />
                    </div>
                    {recommended && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        <Sparkles className="h-3 w-3" /> Smart Match
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">{job.title}</h2>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{job.description}</p>

                  {job.required_skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.required_skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {job.duration} • {job.required_workers} worker(s)
                    </span>
                    <span className="font-bold text-emerald-700">
                      ₹{job.budget_min.toLocaleString("en-IN")} – ₹
                      {job.budget_max.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {job.customer_name} ({job.customer_type || "Customer"}) •{" "}
                    {job.application_count || 0} applied
                  </span>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    View & Apply
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
