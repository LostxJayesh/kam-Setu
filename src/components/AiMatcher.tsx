"use client";

import React, { useState } from "react";
import { Sparkles, Loader2, Search } from "lucide-react";
import { WorkerCard } from "@/components/WorkerCard";
import { useApp } from "@/components/AppProvider";
import type { WorkerProfile } from "@/types";

interface MatchItem {
  worker: WorkerProfile;
  score: number;
  reasons: string[];
}

export function AiMatcher() {
  const { t } = useApp();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchItem[] | null>(null);
  const [error, setError] = useState("");

  const samples = [
    "I need an experienced electrician for home wiring in Pune",
    "Looking for a verified plumber in Mumbai for bathroom leakage",
    "Need a carpenter for modular kitchen in Pune",
  ];

  const handleMatch = async (qText?: string) => {
    const target = (qText ?? query).trim();
    if (!target) return;
    if (qText) setQuery(qText);
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: target }),
      });
      const data = (await res.json()) as {
        error?: string;
        criteria?: { summary: string };
        matches?: MatchItem[];
      };
      if (!res.ok) {
        setError(data.error || "Could not match workers.");
      } else {
        setSummary(data.criteria?.summary || "");
        setMatches(data.matches || []);
      }
    } catch {
      setError("Network error while matching workers.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-sky-50 p-6 sm:p-8 shadow-sm">
      <div className="flex items-center gap-2 text-blue-700 font-bold text-sm">
        <Sparkles className="h-4 w-4" />
        <span>{t("aiMatchTitle")}</span>
      </div>
      <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
        Describe what work you need — get matched with explained worker recommendations
      </h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleMatch();
        }}
        className="mt-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("aiMatchPlaceholder")}
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {t("aiMatchButton")}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {samples.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => void handleMatch(s)}
            className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
          >
            {s}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>
      )}

      {matches && (
        <div className="mt-6">
          {summary && (
            <p className="mb-4 rounded-xl bg-white/90 px-4 py-2.5 text-xs font-semibold text-blue-900 border border-blue-100">
              Extracted Requirements: {summary}
            </p>
          )}
          {matches.length === 0 ? (
            <p className="text-sm text-slate-600">
              No exact matches found. Try broadening your city or profession.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matches.map((item) => (
                <WorkerCard
                  key={item.worker.id}
                  worker={item.worker}
                  matchReasons={item.reasons}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
