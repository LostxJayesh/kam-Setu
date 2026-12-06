"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import { PORTFOLIO_CATEGORIES } from "@/lib/constants";
import type { PortfolioProject } from "@/types";

export default function WorkerPortfolioPage() {
  const { workerProfile, refreshAuth } = useApp();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(PORTFOLIO_CATEGORIES[0]);
  const [location, setLocation] = useState("");
  const [completionDate, setCompletionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [beforeImage, setBeforeImage] = useState("");
  const [afterImage, setAfterImage] = useState("");

  const [aiNotes, setAiNotes] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/worker/portfolio");
      if (res.ok) {
        const d = (await res.json()) as { projects?: PortfolioProject[] };
        setProjects(d.projects || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  const handleUpload = async (file: File, target: "main" | "before" | "after") => {
    setUploadingField(target);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Upload failed.");
        return;
      }
      if (target === "main") setMediaUrl(data.url);
      else if (target === "before") setBeforeImage(data.url);
      else setAfterImage(data.url);
    } finally {
      setUploadingField(null);
    }
  };

  const handleAiAssist = async () => {
    if (!aiNotes.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/portfolio-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes: aiNotes,
          profession: workerProfile?.profession,
          location: location || workerProfile?.location,
        }),
      });
      const data = (await res.json()) as {
        suggestion?: { title: string; description: string; category: string };
      };
      if (res.ok && data.suggestion) {
        setTitle(data.suggestion.title);
        setDescription(data.suggestion.description);
        if (data.suggestion.category) setCategory(data.suggestion.category);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/worker/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          location,
          completion_date: completionDate,
          media_urls: mediaUrl ? [mediaUrl] : [],
          before_image: beforeImage,
          after_image: afterImage,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not add project.");
        return;
      }
      setTitle("");
      setDescription("");
      setLocation("");
      setMediaUrl("");
      setBeforeImage("");
      setAfterImage("");
      setAiNotes("");
      await loadPortfolio();
      await refreshAuth();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/worker/portfolio/${id}`, { method: "DELETE" });
    await loadPortfolio();
    await refreshAuth();
  };

  return (
    <PortalShell allowedRoles={["worker"]} title="My Portfolio" navItems={WORKER_NAV}>
      {/* Add Project Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <h1 className="text-2xl font-extrabold text-slate-900">Add Portfolio Project</h1>

        {/* AI Portfolio Assistant */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-800">
            <Sparkles className="h-4 w-4" />
            AI-Assisted Portfolio Description (Drafts from your real notes)
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="e.g. Installed 12-way MCB box and inverter wiring for 2BHK in Baner"
              className="flex-1 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => void handleAiAssist()}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
            >
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Draft Title & Summary
            </button>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Project Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Complete Kitchen Plumbing Renovation"
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Work Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
              >
                {PORTFOLIO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Location (Optional)
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Kothrud, Pune"
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Completion Date</label>
              <input
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Project Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what work was completed, materials used, and outcome..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          {/* Media Upload Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { key: "main" as const, label: "Project Photo / Video", val: mediaUrl },
              { key: "before" as const, label: "Before Photo (Optional)", val: beforeImage },
              { key: "after" as const, label: "After Photo (Optional)", val: afterImage },
            ].map((slot) => (
              <div key={slot.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-bold text-slate-700">{slot.label}</p>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                  {uploadingField === slot.key ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Choose File
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(f, slot.key);
                    }}
                  />
                </label>
                {slot.val && (
                  <p className="mt-1.5 text-[11px] font-semibold text-emerald-700 truncate">
                    Uploaded: {slot.val}
                  </p>
                )}
              </div>
            ))}
          </div>

          {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Publish to Portfolio
          </button>
        </form>
      </div>

      {/* Existing Projects */}
      <div className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">
          Uploaded Projects ({projects.length})
        </h2>

        {loading ? (
          <p className="text-sm text-slate-500">Loading portfolio...</p>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No projects yet. Upload your first completed project above!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {projects.map((p) => (
              <div
                key={p.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {p.media_urls[0] && (
                  <img
                    src={p.media_urls[0]}
                    alt={p.title}
                    className="h-44 w-full object-cover bg-slate-100"
                  />
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                      {p.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="mt-2 font-bold text-slate-900">{p.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{p.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
