"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import { JobStatusBadge } from "@/components/Badges";
import { JOB_STATUS_ORDER } from "@/lib/constants";
import type { Job, JobStatus } from "@/types";

export default function CustomerJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/jobs?mine=true");
      if (res.ok) {
        const d = (await res.json()) as { jobs?: Job[] };
        setJobs(d.jobs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (jobId: string, status: JobStatus) => {
    await fetch(`/api/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  return (
    <PortalShell allowedRoles={["customer"]} title="My Posted Jobs" navItems={CUSTOMER_NAV}>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">Manage My Jobs</h1>
          <Link
            href="/customer/post-job"
            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
          >
            + Post New Job
          </Link>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading jobs...</p>
        ) : jobs.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">You haven&apos;t posted any jobs yet.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {jobs.map((job) => (
              <div key={job.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-700"
                    >
                      {job.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {job.profession} • {job.location} • ₹
                      {job.budget_min.toLocaleString("en-IN")} – ₹
                      {job.budget_max.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <JobStatusBadge status={job.status} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-600">Lifecycle Status:</label>
                    <select
                      value={job.status}
                      onChange={(e) => void updateStatus(job.id, e.target.value as JobStatus)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800"
                    >
                      {JOB_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Link
                    href="/customer/applications"
                    className="rounded-xl bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                  >
                    Applications ({job.application_count || 0})
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
