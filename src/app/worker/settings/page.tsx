"use client";

import React, { useState } from "react";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import type { Language } from "@/types";

export default function WorkerSettingsPage() {
  const { user, language, setLanguage, refreshAuth } = useApp();
  const [city, setCity] = useState(user?.city || "");
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ city, preferred_language: language }),
    });
    await refreshAuth();
    setSaved(true);
  };

  return (
    <PortalShell allowedRoles={["worker"]} title="Settings" navItems={WORKER_NAV}>
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <h1 className="text-2xl font-extrabold text-slate-900">Account Settings</h1>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Preferred Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="mt-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold"
          >
            {(Object.keys(LANGUAGE_LABELS) as Language[]).map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Default City</label>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full max-w-sm rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
          />
        </div>

        {saved && <p className="text-xs font-semibold text-emerald-700">Settings saved!</p>}

        <button
          type="submit"
          className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white"
        >
          Save Settings
        </button>
      </form>
    </PortalShell>
  );
}
