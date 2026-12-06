"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Briefcase,
  Camera,
  Eye,
  FileCheck2,
  Mail,
  QrCode,
  UserCog,
} from "lucide-react";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import { AvailabilityBadge, VerificationBadge } from "@/components/Badges";
import type {
  AvailabilityStatus,
  HiringEnquiry,
  JobApplication,
  NotificationItem,
} from "@/types";

export default function WorkerDashboardPage() {
  const { user, workerProfile, refreshAuth, t } = useApp();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [enquiries, setEnquiries] = useState<HiringEnquiry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [updatingAvail, setUpdatingAvail] = useState(false);

  const loadData = useCallback(async () => {
    const [appRes, enqRes, notifRes] = await Promise.all([
      fetch("/api/applications"),
      fetch("/api/enquiries"),
      fetch("/api/notifications"),
    ]);
    if (appRes.ok) {
      const d = (await appRes.json()) as { applications?: JobApplication[] };
      setApplications(d.applications || []);
    }
    if (enqRes.ok) {
      const d = (await enqRes.json()) as { enquiries?: HiringEnquiry[] };
      setEnquiries(d.enquiries || []);
    }
    if (notifRes.ok) {
      const d = (await notifRes.json()) as { notifications?: NotificationItem[] };
      setNotifications((d.notifications || []).slice(0, 4));
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAvailabilityChange = async (next: AvailabilityStatus) => {
    setUpdatingAvail(true);
    try {
      await fetch("/api/worker/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: next }),
      });
      await refreshAuth();
    } finally {
      setUpdatingAvail(false);
    }
  };

  return (
    <PortalShell allowedRoles={["worker"]} title="Worker Portal" navItems={WORKER_NAV}>
      {/* Welcome Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              {t("workerDashboardTitle")}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {t("welcomeBack")}, {user?.full_name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {workerProfile && (
                <>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-mono font-bold text-slate-700">
                    {workerProfile.worker_id}
                  </span>
                  <VerificationBadge status={workerProfile.verification_status} />
                  <AvailabilityBadge availability={workerProfile.availability} />
                </>
              )}
            </div>
          </div>

          {/* Availability Toggle */}
          {workerProfile && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="block text-[11px] font-bold uppercase text-slate-500">
                Work Availability
              </label>
              <select
                disabled={updatingAvail}
                value={workerProfile.availability}
                onChange={(e) =>
                  void handleAvailabilityChange(e.target.value as AvailabilityStatus)
                }
                className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
              >
                <option value="available">Available Now</option>
                <option value="busy">Busy on Project</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          )}
        </div>

        {/* Profile Completion Bar */}
        {workerProfile && (
          <div className="mt-5 rounded-2xl bg-blue-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-bold text-blue-950">
              <span>{t("profileCompletion")}</span>
              <span>{workerProfile.completion_percentage}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-blue-700 transition-all"
                style={{ width: `${workerProfile.completion_percentage}%` }}
              />
            </div>
            {workerProfile.completion_percentage < 100 && (
              <p className="mt-2 text-xs text-blue-800">
                Add skills, bio, and portfolio photos to reach 100% and rank higher in customer searches.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/worker/profile"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <UserCog className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">{t("editProfile")}</span>
        </Link>
        <Link
          href="/worker/portfolio"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <Camera className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">{t("addProject")}</span>
        </Link>
        <Link
          href="/jobs"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <Briefcase className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">Find Jobs</span>
        </Link>
        <Link
          href="/worker/qr"
          className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
        >
          <QrCode className="h-6 w-6 text-blue-700" />
          <span className="text-xs font-bold text-slate-800">View My QR Code</span>
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Camera className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {workerProfile?.project_count || 0}
          </p>
          <p className="text-xs text-slate-500">Portfolio Projects</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <FileCheck2 className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{applications.length}</p>
          <p className="text-xs text-slate-500">Job Applications</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Mail className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{enquiries.length}</p>
          <p className="text-xs text-slate-500">Hiring Enquiries</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Eye className="h-5 w-5 text-blue-700" />
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {workerProfile?.profile_views || 0}
          </p>
          <p className="text-xs text-slate-500">Profile Views</p>
        </div>
      </div>

      {/* Hiring Enquiries & Recent Notifications */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Recent Hiring Enquiries</h2>
          {enquiries.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No direct enquiries yet.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {enquiries.slice(0, 4).map((enq) => (
                <div key={enq.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{enq.subject}</span>
                    <span className="text-blue-700">{enq.customer_name}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{enq.message}</p>
                  {enq.customer_phone && (
                    <p className="mt-1 font-semibold text-emerald-700">
                      Phone: {enq.customer_phone}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-700" />
              Recent Notifications
            </h2>
            <Link href="/worker/notifications" className="text-xs font-bold text-blue-700">
              View All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">You are all caught up!</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl p-3 text-xs ${
                    n.is_read ? "bg-slate-50 text-slate-600" : "bg-blue-50 text-blue-950"
                  }`}
                >
                  <p className="font-bold">{n.title}</p>
                  <p className="mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
