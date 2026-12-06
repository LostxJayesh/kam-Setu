"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Briefcase, ClipboardList, PlusCircle, Search } from "lucide-react";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import { JobStatusBadge } from "@/components/Badges";
import type { Job, JobApplication, WorkerProfile } from "@/types";

export default function CustomerDashboardPage() {
  const { user, t } = useApp();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [savedWorkers, setSavedWorkers] = useState<WorkerProfile[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/jobs?mine=true").then((r) => (r.ok ? r.json() : { jobs: [] })),
      fetch("/api/applications").then((r) => (r.ok ? r.json() : { applications: [] })),
      fetch("/api/saved-workers").then((r) => (r.ok ? r.json() : { workers: [] })),
    ])
      .then(
        ([jData, aData, sData]: [
          { jobs?: Job[] },
          { applications?: JobApplication[] },
          { workers?: WorkerProfile[] },
        ]) => {
          setJobs(jData.jobs || []);
          setApplications(aData.applications || []);
          setSavedWorkers(sData.workers || []);
        }
      )
      .catch(() => {});
  }, []);

  return (
    <PortalShell allowedRoles={["customer"]} title="Customer Portal" navItems={CUSTOMER_NAV}>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
          {t("customerDashboardTitle")}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
          {t("welcomeBack")}, {user?.full_name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {user?.customer_type || "Customer"} • {user?.city || "India"}
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/workers"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <Search className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">Find Workers</span>
        </Link>
        <Link
          href="/customer/post-job"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <PlusCircle className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">Post a Job</span>
        </Link>
        <Link
          href="/customer/jobs"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <Briefcase className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">Manage Jobs</span>
        </Link>
        <Link
          href="/customer/applications"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <ClipboardList className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">View Applications</span>
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Briefcase className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{jobs.length}</p>
          <p className="text-xs text-slate-500">Posted Jobs</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <ClipboardList className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{applications.length}</p>
          <p className="text-xs text-slate-500">Total Applications</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Bookmark className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{savedWorkers.length}</p>
          <p className="text-xs text-slate-500">Saved Workers</p>
        </div>
      </div>

      {/* Recent Posted Jobs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Posted Jobs</h2>
          <Link href="/customer/jobs" className="text-xs font-bold text-blue-700">
            Manage All
          </Link>
        </div>
        {jobs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No jobs posted yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {jobs.slice(0, 4).map((j) => (
              <div
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{j.title}</p>
                  <p className="text-xs text-slate-500">
                    {j.profession} • {j.location} • {j.application_count || 0} applications
                  </p>
                </div>
                <JobStatusBadge status={j.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
