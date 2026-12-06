"use client";

import React, { useState } from "react";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import { CUSTOMER_TYPES } from "@/lib/constants";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import type { Language } from "@/types";

export default function CustomerSettingsPage() {
  const { user, language, setLanguage, refreshAuth } = useApp();
  const [city, setCity] = useState(user?.city || "");
  const [customerType, setCustomerType] = useState(user?.customer_type || CUSTOMER_TYPES[0]);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        city,
        customer_type: customerType,
        preferred_language: language,
      }),
    });
    await refreshAuth();
    setSaved(true);
  };

  return (
    <PortalShell allowedRoles={["customer"]} title="Settings" navItems={CUSTOMER_NAV}>
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <h1 className="text-2xl font-extrabold text-slate-900">Customer Settings</h1>
        <div>
          <label className="block text-sm font-semibold text-slate-700">Customer Type</label>
          <select
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value)}
            className="mt-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
          >
            {CUSTOMER_TYPES.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Preferred Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="mt-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
          >
            {(Object.keys(LANGUAGE_LABELS) as Language[]).map((l) => (
              <option key={l} value={l}>
                {LANGUAGE_LABELS[l]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">City</label>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full max-w-sm rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
          />
        </div>

        {saved && <p className="text-xs font-semibold text-emerald-700">Settings updated!</p>}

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
