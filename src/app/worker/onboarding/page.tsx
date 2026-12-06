"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import {
  VoiceProfileBuilder,
  type VoiceExtractedData,
} from "@/components/VoiceProfileBuilder";
import {
  COMMON_SKILLS_BY_PROFESSION,
  INDIAN_CITIES,
  PROFESSIONS,
  WORK_TYPES,
} from "@/lib/constants";

export default function WorkerOnboardingPage() {
  const router = useRouter();
  const { user, workerProfile, refreshAuth } = useApp();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profession, setProfession] = useState<string>(PROFESSIONS[0]);
  const [experienceYears, setExperienceYears] = useState(2);
  const [location, setLocation] = useState("Pune");
  const [preferredWorkType, setPreferredWorkType] = useState<string>(WORK_TYPES[0]);
  const [skills, setSkills] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setPhone(user.phone || "");
    }
    if (workerProfile) {
      if (workerProfile.profession) setProfession(workerProfile.profession);
      setExperienceYears(workerProfile.experience_years || 0);
      if (workerProfile.location) setLocation(workerProfile.location);
      if (workerProfile.preferred_work_type) setPreferredWorkType(workerProfile.preferred_work_type);
      setSkills(workerProfile.skills || []);
      setBio(workerProfile.bio || "");
    }
  }, [user, workerProfile]);

  const handleVoiceApply = (data: VoiceExtractedData) => {
    if (data.full_name) setFullName(data.full_name);
    if (data.profession) setProfession(data.profession);
    if (data.experience_years !== undefined) setExperienceYears(data.experience_years);
    if (data.location) setLocation(data.location);
    if (data.skills.length > 0) {
      setSkills((prev) => Array.from(new Set([...prev, ...data.skills])));
    }
    if (data.bio) setBio(data.bio);
  };

  const toggleSkill = (sk: string) => {
    setSkills((prev) =>
      prev.includes(sk) ? prev.filter((item) => item !== sk) : [...prev, sk]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/worker/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          profession,
          experience_years: Number(experienceYears),
          location,
          preferred_work_type: preferredWorkType,
          skills,
          bio,
          onboarding_completed: true,
        }),
      });
      if (res.ok) {
        await refreshAuth();
        setSavedMsg("Profile saved! Redirecting to your Worker Dashboard...");
        setTimeout(() => router.push("/worker"), 900);
      }
    } finally {
      setSaving(false);
    }
  };

  const suggestedSkills = COMMON_SKILLS_BY_PROFESSION[profession] || [];

  return (
    <PortalShell allowedRoles={["worker"]} title="Worker Onboarding" navItems={WORKER_NAV}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Complete Your Digital Worker Identity
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Use voice input in Marathi, Hindi, or English — or fill in the simple steps below.
          </p>
        </div>

        <VoiceProfileBuilder onApply={handleVoiceApply} />

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Full Name *</label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Primary Profession *
              </label>
              <select
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium"
              >
                {PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Experience (Years) *
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">City / Area *</label>
              <input
                required
                list="onboard-cities"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
              />
              <datalist id="onboard-cities">
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Preferred Work Type
              </label>
              <select
                value={preferredWorkType}
                onChange={(e) => setPreferredWorkType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
              >
                {WORK_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Select Your Skills ({skills.length} selected)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedSkills.map((sk) => {
                const selected = skills.includes(sk);
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => toggleSkill(sk)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      selected
                        ? "bg-blue-700 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50"
                    }`}
                  >
                    {selected ? `✓ ${sk}` : `+ ${sk}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Short Professional Introduction
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Briefly describe your work experience and tools/specialties..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {savedMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save & Complete Profile
          </button>
        </form>
      </div>
    </PortalShell>
  );
}
