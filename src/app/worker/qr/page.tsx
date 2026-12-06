"use client";

import React from "react";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import { QrCard } from "@/components/QrCard";
import { useApp } from "@/components/AppProvider";

export default function WorkerQrPage() {
  const { workerProfile } = useApp();

  return (
    <PortalShell allowedRoles={["worker"]} title="QR Digital ID" navItems={WORKER_NAV}>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My QR Digital Identity</h1>
          <p className="mt-1 text-sm text-slate-600">
            Share this QR code with customers or print it on your physical visiting / ID card.
            Scanning opens your public profile and never exposes private documents.
          </p>
        </div>
        {workerProfile ? (
          <QrCard worker={workerProfile} />
        ) : (
          <p className="text-sm text-slate-500">Loading your QR identity...</p>
        )}
      </div>
    </PortalShell>
  );
}
