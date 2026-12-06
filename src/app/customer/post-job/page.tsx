"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlusCircle } from "lucide-react";
import { CUSTOMER_NAV, PortalShell } from "@/components/PortalShell";
import { COMMON_SKILLS_BY_PROFESSION, INDIAN_CITIES, PROFESSIONS } from "@/lib/constants";

export default function CustomerPostJobPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [profession, setProfession] = useState<string>(PROFESSIONS[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("Pune");
  const [budgetMin, setBudgetMin] = useState(2000);
  const [budgetMax, setBudgetMax] = useState(5000);
  const [duration, setDuration] = useState("2 Days");
  const [requiredWorkers, setRequiredWorkers] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submitJob = async (status: "published" | "draft") => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          profession,
          description,
          location,
          budget_min: Number(budgetMin),
          budget_max: Number(budgetMax),
          duration,
          required_workers: Number(requiredWorkers),
          preferred_start_date: startDate,
          contact_info: contactInfo,
          required_skills: requiredSkills,
          status,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not create job.");
        return;
      }
      router.push("/customer/jobs");
    } finally {
      setLoading(false);
    }
  };

  const suggestedSkills = COMMON_SKILLS_BY_PROFESSION[profession] || [];

  return (
    <PortalShell allowedRoles={["customer"]} title="Post a Job" navItems={CUSTOMER_NAV}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitJob("published");
        }}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <h1 className="text-2xl font-extrabold text-slate-900">Post a Job Requirement</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-slate-700">Job Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 2BHK Bathroom Waterproofing & Pipe Repair"
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Required Profession *
            </label>
            <select
              value={profession}
              onChange={(e) => {
                setProfession(e.target.value);
                setRequiredSkills([]);
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
            >
              {PROFESSIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Job Location *</label>
            <input
              required
              list="job-cities"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Locality, City"
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
            <datalist id="job-cities">
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Min Budget (₹)</label>
            <input
              type="number"
              min={0}
              value={budgetMin}
              onChange={(e) => setBudgetMin(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Max Budget (₹)</label>
            <input
              type="number"
              min={0}
              value={budgetMax}
              onChange={(e) => setBudgetMax(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Job Duration</label>
            <input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 3 Days"
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Required Workers</label>
            <input
              type="number"
              min={1}
              max={50}
              value={requiredWorkers}
              onChange={(e) => setRequiredWorkers(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Preferred Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Contact Phone / Info
            </label>
            <input
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Required Skills</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestedSkills.map((sk) => {
              const active = requiredSkills.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() =>
                    setRequiredSkills((prev) =>
                      prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]
                    )
                  }
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    active
                      ? "bg-blue-700 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {active ? `✓ ${sk}` : `+ ${sk}`}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">Job Description *</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the scope of work, materials availability, and site timing..."
            className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
        </div>

        {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
            Publish Job Now
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void submitJob("draft")}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Save as Draft
          </button>
        </div>
      </form>
    </PortalShell>
  );
}
