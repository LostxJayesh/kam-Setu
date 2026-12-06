"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Loader2, MapPin, Users } from "lucide-react";
import { JobStatusBadge } from "@/components/Badges";
import { useApp } from "@/components/AppProvider";
import type { Job, JobApplication } from "@/types";

export default function JobDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useApp();

  const [job, setJob] = useState<Job | null>(null);
  const [myApplication, setMyApplication] = useState<JobApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [applyMsg, setApplyMsg] = useState("");
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  const loadJob = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(id)}`);
      if (!res.ok) {
        setJob(null);
        return;
      }
      const data = (await res.json()) as {
        job: Job;
        myApplication?: JobApplication | null;
      };
      setJob(data.job);
      setMyApplication(data.myApplication || null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadJob();
  }, [loadJob]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    setError("");
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(id)}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_message: applyMsg }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not submit application.");
      } else {
        await loadJob();
      }
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-blue-700" /> Loading job details...
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">Job Not Found</h1>
        <Link href="/jobs" className="mt-4 inline-block text-sm font-bold text-blue-700">
          Back to Job Listings
        </Link>
      </div>
    );
  }

  const canApply =
    user?.role === "worker" &&
    job.status !== "closed" &&
    job.status !== "completed" &&
    (!myApplication || myApplication.status === "withdrawn");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Link href="/jobs" className="text-xs font-bold text-blue-700 hover:underline">
        ← Back to all jobs
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              {job.profession}
            </span>
            <JobStatusBadge status={job.status} />
          </div>
          <span className="text-sm font-extrabold text-emerald-700">
            ₹{job.budget_min.toLocaleString("en-IN")} – ₹{job.budget_max.toLocaleString("en-IN")}
          </span>
        </div>

        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">{job.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Posted by <span className="font-semibold text-slate-700">{job.customer_name}</span> (
          {job.customer_type || "Customer"})
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-700" />
            <span>{job.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-700" />
            <span>
              Duration: {job.duration}
              {job.preferred_start_date ? ` • Start: ${job.preferred_start_date}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-700" />
            <span>
              {job.required_workers} worker(s) needed • {job.application_count || 0} applied
            </span>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Job Description
          </h2>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {job.description}
          </p>
        </div>

        {job.required_skills.length > 0 && (
          <div className="mt-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Required Skills
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.required_skills.map((s) => (
                <span
                  key={s}
                  className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Application Section */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          {!user ? (
            <div className="rounded-2xl bg-blue-50 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm font-semibold text-blue-900">
                Sign in as a Worker to apply for this job.
              </p>
              <Link
                href="/login"
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white"
              >
                Login to Apply
              </Link>
            </div>
          ) : user.role === "customer" && user.id === job.customer_id ? (
            <div className="flex items-center justify-between rounded-2xl bg-blue-50 p-4">
              <span className="text-sm font-semibold text-blue-900">
                You posted this job ({job.application_count || 0} applications).
              </span>
              <Link
                href="/customer/applications"
                className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
              >
                Review Applicants
              </Link>
            </div>
          ) : user.role === "worker" ? (
            myApplication && myApplication.status !== "withdrawn" ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-emerald-800">
                  <CheckCircle2 className="h-5 w-5" />
                  <div>
                    <p className="text-sm font-bold">
                      Application Submitted (Status: {myApplication.status})
                    </p>
                    <p className="text-xs text-emerald-700">
                      Track progress anytime from your Worker Dashboard.
                    </p>
                  </div>
                </div>
                <Link
                  href="/worker/applications"
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                >
                  My Applications
                </Link>
              </div>
            ) : canApply ? (
              <form onSubmit={handleApply} className="space-y-3">
                <h3 className="text-base font-bold text-slate-900">Apply for this Job</h3>
                <textarea
                  rows={3}
                  value={applyMsg}
                  onChange={(e) => setApplyMsg(e.target.value)}
                  placeholder="Write a brief message about your relevant experience and availability..."
                  className="w-full rounded-xl border border-slate-200 p-3.5 text-sm"
                />
                {error && <p className="text-xs text-rose-700">{error}</p>}
                <button
                  type="submit"
                  disabled={applying}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {applying && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Application
                </button>
              </form>
            ) : (
              <p className="text-sm text-slate-500">This job is currently closed for applications.</p>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
