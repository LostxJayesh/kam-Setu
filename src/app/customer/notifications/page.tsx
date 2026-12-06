"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import type { NotificationItem } from "@/types";

export default function CustomerNotificationsPage() {
  const { refreshNotifications } = useApp();
  const [items, setItems] = useState<NotificationItem[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const d = (await res.json()) as { notifications?: NotificationItem[] };
      setItems(d.notifications || []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markAll = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    await load();
    await refreshNotifications();
  };

  return (
    <PortalShell allowedRoles={["customer"]} title="Notifications" navItems={CUSTOMER_NAV}>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Bell className="h-5 w-5 text-blue-700" /> Notifications
          </h1>
          <button
            type="button"
            onClick={markAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700"
          >
            <CheckCheck className="h-4 w-4 text-blue-700" /> Mark all read
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {items.length === 0 ? (
            <p className="text-sm text-slate-500">No notifications yet.</p>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                  n.is_read ? "border-slate-200 bg-white" : "border-blue-200 bg-blue-50/60"
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                </div>
                {n.link && (
                  <Link
                    href={n.link}
                    className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Open
                  </Link>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </PortalShell>
  );
}
