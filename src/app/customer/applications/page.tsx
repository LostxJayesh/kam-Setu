"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import type { ApplicationStatus, JobApplication } from "@/types";

export default function CustomerApplicationsPage() {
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

  const updateAppStatus = async (id: string, status: ApplicationStatus) => {
    await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  return (
    <PortalShell allowedRoles={["customer"]} title="Applications" navItems={CUSTOMER_NAV}>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Worker Applications Received</h1>
        <p className="mt-1 text-sm text-slate-600">
          Shortlist, accept, or reject applicants for your posted jobs
        </p>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading applications...</p>
        ) : applications.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No worker applications received yet.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-blue-700">
                      Job: {app.job?.title}
                    </p>
                    {app.worker ? (
                      <Link
                        href={`/workers/${app.worker.worker_id}`}
                        className="mt-1 block text-base font-bold text-slate-900 hover:text-blue-700"
                      >
                        {app.worker.full_name} ({app.worker.profession} •{" "}
                        {app.worker.experience_years} yrs)
                      </Link>
                    ) : (
                      <p className="font-bold text-slate-900">Applicant</p>
                    )}
                    {app.worker?.phone && (
                      <p className="text-xs text-slate-600">Contact: {app.worker.phone}</p>
                    )}
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-blue-800">
                    {app.status}
                  </span>
                </div>

                {app.application_message && (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    &ldquo;{app.application_message}&rdquo;
                  </p>
                )}

                {app.status !== "withdrawn" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void updateAppStatus(app.id, "shortlisted")}
                      className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                    >
                      Shortlist
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateAppStatus(app.id, "accepted")}
                      className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Accept Worker
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateAppStatus(app.id, "rejected")}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
