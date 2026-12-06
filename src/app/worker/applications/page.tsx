"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import type { JobApplication } from "@/types";

export default function WorkerApplicationsPage() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/applications");
      if (res.ok) {
        const d = (await res.json()) as { applications?: JobApplication[] };
        setApplications(d.applications || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleWithdraw = async (id: string) => {
    await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "withdrawn" }),
    });
    await load();
  };

  return (
    <PortalShell allowedRoles={["worker"]} title="My Applications" navItems={WORKER_NAV}>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">My Job Applications</h1>
          <Link
            href="/jobs"
            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
          >
            Browse Jobs
          </Link>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading applications...</p>
        ) : applications.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            You haven&apos;t applied to any jobs yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
              >
                <div>
                  <Link
                    href={`/jobs/${app.job_id}`}
                    className="text-base font-bold text-slate-900 hover:text-blue-700"
                  >
                    {app.job?.title || "Job"}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {app.job?.location} • {app.job?.profession}
                  </p>
                  {app.application_message && (
                    <p className="mt-1.5 text-xs text-slate-600">
                      &ldquo;{app.application_message}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-blue-800">
                    {app.status}
                  </span>
                  {(app.status === "pending" || app.status === "shortlisted") && (
                    <button
                      type="button"
                      onClick={() => void handleWithdraw(app.id)}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
