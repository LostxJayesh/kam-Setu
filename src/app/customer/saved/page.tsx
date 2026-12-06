"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import { WorkerCard } from "@/components/WorkerCard";
import type { WorkerProfile } from "@/types";

export default function CustomerSavedWorkersPage() {
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/saved-workers");
    if (res.ok) {
      const d = (await res.json()) as { workers?: WorkerProfile[] };
      setWorkers(d.workers || []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const removeSaved = async (workerId: string) => {
    await fetch(`/api/saved-workers?worker_id=${encodeURIComponent(workerId)}`, {
      method: "DELETE",
    });
    await load();
  };

  return (
    <PortalShell allowedRoles={["customer"]} title="Saved Workers" navItems={CUSTOMER_NAV}>
      <div className="space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Saved & Shortlisted Workers</h1>
        {workers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No saved workers yet. Bookmark workers from the Find Workers directory!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {workers.map((w) => (
              <WorkerCard key={w.id} worker={w} isSaved={true} onToggleSave={removeSaved} />
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
