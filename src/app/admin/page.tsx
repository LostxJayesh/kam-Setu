"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Flag,
  ShieldCheck,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { JobStatusBadge } from "@/components/Badges";
import type { Job, ReportItem, Review, User, VerificationRequest } from "@/types";

interface AdminOverviewData {
  counts: {
    totalUsers: number;
    totalWorkers: number;
    verifiedWorkers: number;
    pendingVerifications: number;
    totalProjects: number;
    totalJobs: number;
    completedJobs: number;
    totalApplications: number;
    totalReviews: number;
    openReports: number;
  };
  users: User[];
  verifications: VerificationRequest[];
  jobs: Job[];
  reviews: Review[];
  reports: ReportItem[];
}

type AdminTab = "overview" | "verifications" | "users" | "jobs" | "reviews" | "reports";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [tab, setTab] = useState<AdminTab>("overview");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleVerificationDecision = async (id: string, status: "verified" | "rejected") => {
    await fetch(`/api/admin/verifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const handleToggleUserStatus = async (userId: string, nextStatus: "active" | "suspended") => {
    await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await load();
  };

  const handleModerateJob = async (jobId: string, status: "published" | "closed") => {
    await fetch(`/api/admin/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const handleModerateReview = async (revId: string, moderation_status: "approved" | "hidden") => {
    await fetch(`/api/admin/reviews/${revId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moderation_status }),
    });
    await load();
  };

  const handleReportAction = async (repId: string, status: "resolved" | "dismissed") => {
    await fetch(`/api/admin/reports/${repId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  return (
    <PortalShell
      allowedRoles={["admin"]}
      title="Admin Center"
      navItems={[{ href: "/admin", label: "Admin Dashboard" }]}
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" /> Platform Governance
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              KAAM-SETU Admin Control Center
            </h1>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-100 pb-4">
          {(
            [
              { id: "overview", label: "Overview & Analytics" },
              {
                id: "verifications",
                label: `Verifications (${data?.counts.pendingVerifications ?? 0})`,
              },
              { id: "users", label: `Users (${data?.counts.totalUsers ?? 0})` },
              { id: "jobs", label: `Jobs (${data?.counts.totalJobs ?? 0})` },
              { id: "reviews", label: `Reviews (${data?.counts.totalReviews ?? 0})` },
              { id: "reports", label: `Reports (${data?.counts.openReports ?? 0})` },
            ] as Array<{ id: AdminTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === item.id
                  ? "bg-blue-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {!data ? (
          <p className="py-10 text-sm text-slate-500">Loading platform analytics...</p>
        ) : (
          <div className="mt-6">
            {tab === "overview" && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: "Total Registered Users", val: data.counts.totalUsers, icon: Users },
                  { label: "Verified Workers", val: data.counts.verifiedWorkers, icon: BadgeCheck },
                  { label: "Portfolio Projects", val: data.counts.totalProjects, icon: Star },
                  { label: "Published Jobs", val: data.counts.totalJobs, icon: Briefcase },
                  { label: "Job Applications", val: data.counts.totalApplications, icon: CheckCircle2 },
                  { label: "Completed Jobs", val: data.counts.completedJobs, icon: CheckCircle2 },
                  {
                    label: "Pending Verifications",
                    val: data.counts.pendingVerifications,
                    icon: ShieldCheck,
                  },
                  { label: "Open Safety Reports", val: data.counts.openReports, icon: Flag },
                ].map((m) => (
                  <div key={m.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <m.icon className="h-5 w-5 text-blue-700" />
                    <p className="mt-2 text-2xl font-extrabold text-slate-900">{m.val}</p>
                    <p className="text-xs text-slate-600">{m.label}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "verifications" && (
              <div className="space-y-3">
                {data.verifications.map((vr) => (
                  <div
                    key={vr.id}
                    className="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {vr.worker_name} ({vr.worker_code}) — {vr.worker_profession}
                      </p>
                      <p className="text-xs text-blue-700 font-semibold mt-0.5">
                        {vr.verification_type}: {vr.document_reference}
                      </p>
                      {vr.notes && <p className="text-xs text-slate-600 mt-1">{vr.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize">
                        {vr.status}
                      </span>
                      {vr.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleVerificationDecision(vr.id, "verified")}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleVerificationDecision(vr.id, "rejected")}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "users" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5 pr-3">Name</th>
                      <th className="py-2.5 pr-3">Email</th>
                      <th className="py-2.5 pr-3">Role</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3 font-bold text-slate-900">{u.full_name}</td>
                        <td className="py-3 pr-3 text-slate-600">{u.email}</td>
                        <td className="py-3 pr-3 capitalize">{u.role}</td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-bold ${
                              u.status === "active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3">
                          {u.role !== "admin" && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleToggleUserStatus(
                                  u.id,
                                  u.status === "active" ? "suspended" : "active"
                                )
                              }
                              className="rounded-lg border border-slate-200 px-3 py-1 font-semibold hover:bg-slate-50"
                            >
                              {u.status === "active" ? "Suspend" : "Activate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "jobs" && (
              <div className="space-y-3">
                {data.jobs.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">
                        {j.customer_name} • {j.profession} • {j.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <JobStatusBadge status={j.status} />
                      {j.status !== "closed" ? (
                        <button
                          type="button"
                          onClick={() => void handleModerateJob(j.id, "closed")}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                        >
                          Close Job
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleModerateJob(j.id, "published")}
                          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"
                        >
                          Re-publish
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "reviews" && (
              <div className="space-y-3">
                {data.reviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {r.customer_name} — {r.rating}/5 ★ ({r.job_title})
                      </p>
                      <p className="text-xs text-slate-600 mt-1">{r.review_text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleModerateReview(
                          r.id,
                          r.moderation_status === "approved" ? "hidden" : "approved"
                        )
                      }
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700"
                    >
                      {r.moderation_status === "approved" ? "Hide Review" : "Restore Review"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tab === "reports" && (
              <div className="space-y-3">
                {data.reports.length === 0 ? (
                  <p className="text-sm text-slate-500">No safety reports submitted.</p>
                ) : (
                  data.reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {rep.target_type.toUpperCase()} ({rep.target_id}) — {rep.reason}
                        </p>
                        <p className="text-xs text-slate-500">
                          Reported by {rep.reporter_name} • Status: {rep.status}
                        </p>
                      </div>
                      {rep.status === "open" && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleReportAction(rep.id, "resolved")}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReportAction(rep.id, "dismissed")}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
