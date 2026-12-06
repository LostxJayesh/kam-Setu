"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, Upload } from "lucide-react";
import { PortalShell, WORKER_NAV } from "@/components/PortalShell";
import { useApp } from "@/components/AppProvider";
import { VerificationBadge } from "@/components/Badges";
import {
  COMMON_SKILLS_BY_PROFESSION,
  PROFESSIONS,
  WORK_TYPES,
} from "@/lib/constants";

export default function WorkerProfileEditPage() {
  const { user, workerProfile, refreshAuth } = useApp();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profession, setProfession] = useState<string>(PROFESSIONS[0]);
  const [experienceYears, setExperienceYears] = useState(0);
  const [location, setLocation] = useState("");
  const [preferredAreas, setPreferredAreas] = useState("");
  const [preferredWorkType, setPreferredWorkType] = useState<string>(WORK_TYPES[0]);
  const [bio, setBio] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [showPhone, setShowPhone] = useState(true);
  const [showEmail, setShowEmail] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Verification submission
  const [verType, setVerType] = useState("Aadhaar / Government ID");
  const [docRef, setDocRef] = useState("");
  const [verNotes, setVerNotes] = useState("");
  const [verStatusMsg, setVerStatusMsg] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setPhone(user.phone || "");
    }
    if (workerProfile) {
      setProfession(workerProfile.profession || PROFESSIONS[0]);
      setExperienceYears(workerProfile.experience_years || 0);
      setLocation(workerProfile.location || "");
      setPreferredAreas(workerProfile.preferred_areas || "");
      setPreferredWorkType(workerProfile.preferred_work_type || WORK_TYPES[0]);
      setBio(workerProfile.bio || "");
      setProfileImage(workerProfile.profile_image || "");
      setSkills(workerProfile.skills || []);
      setVisibility(workerProfile.profile_visibility);
      setShowPhone(workerProfile.show_phone);
      setShowEmail(workerProfile.show_email);
    }
  }, [user, workerProfile]);

  const handlePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string };
      if (res.ok && data.url) {
        setProfileImage(data.url);
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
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
          preferred_areas: preferredAreas,
          preferred_work_type: preferredWorkType,
          bio,
          profile_image: profileImage,
          skills,
          profile_visibility: visibility,
          show_phone: showPhone,
          show_email: showEmail,
          onboarding_completed: true,
        }),
      });
      if (res.ok) {
        await refreshAuth();
        setSavedMsg("Profile updated successfully!");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerStatusMsg("");
    const res = await fetch("/api/worker/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verification_type: verType,
        document_reference: docRef,
        notes: verNotes,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      await refreshAuth();
      setVerStatusMsg(
        "Verification request submitted! Your status is now Pending Admin Review."
      );
      setDocRef("");
      setVerNotes("");
    } else {
      setVerStatusMsg(data.error || "Could not submit verification.");
    }
  };

  const suggested = COMMON_SKILLS_BY_PROFESSION[profession] || [];

  return (
    <PortalShell allowedRoles={["worker"]} title="My Profile" navItems={WORKER_NAV}>
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Edit Worker Profile</h1>
            <p className="text-xs text-slate-500 font-mono">
              Worker ID: {workerProfile?.worker_id}
            </p>
          </div>
          {workerProfile && <VerificationBadge status={workerProfile.verification_status} />}
        </div>

        {/* Profile Photo */}
        <div className="flex items-center gap-4">
          <img
            src={
              profileImage ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || "Worker")}&background=1d4ed8&color=fff`
            }
            alt="Profile preview"
            className="h-20 w-20 rounded-2xl object-cover border border-slate-200"
          />
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
              {uploadingPhoto ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Upload Profile Photograph
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handlePhotoUpload(file);
                }}
              />
            </label>
            <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP up to 5 MB</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700">Occupation</label>
            <select
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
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
            <label className="block text-sm font-semibold text-slate-700">Experience (Years)</label>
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
            <label className="block text-sm font-semibold text-slate-700">Primary Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Preferred Working Areas
            </label>
            <input
              value={preferredAreas}
              onChange={(e) => setPreferredAreas(e.target.value)}
              placeholder="e.g. Kothrud, Baner, Wakad"
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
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

        {/* Skills */}
        <div>
          <label className="block text-sm font-semibold text-slate-700">Skills</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggested.map((sk) => {
              const active = skills.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() =>
                    setSkills((prev) =>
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
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              placeholder="Add custom skill..."
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (customSkill.trim()) {
                  setSkills((p) => Array.from(new Set([...p, customSkill.trim()])));
                  setCustomSkill("");
                }
              }}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
            >
              Add Skill
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">
            Short Professional Description
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
        </div>

        {/* Privacy Controls */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Privacy & Visibility Controls
          </p>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <span>Profile Visibility:</span>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as "public" | "private")}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold"
              >
                <option value="public">Public (Searchable & QR Ready)</option>
                <option value="private">Private (Hidden)</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={showPhone}
                onChange={(e) => setShowPhone(e.target.checked)}
              />
              Show Phone on Public Profile
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={showEmail}
                onChange={(e) => setShowEmail(e.target.checked)}
              />
              Show Email on Public Profile
            </label>
          </div>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> {savedMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Profile Changes
        </button>
      </form>

      {/* Verification Request Section */}
      <form
        onSubmit={handleVerificationSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-blue-800">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Apply for Trust Verification Badge
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          Submit a masked ID or trade certificate reference. Verified badges are granted only after
          administrator review and are never exposed on your QR code.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select
            value={verType}
            onChange={(e) => setVerType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
          >
            <option>Aadhaar / Government ID</option>
            <option>ITI / Skill India Certificate</option>
            <option>Contractor Reference</option>
          </select>
          <input
            required
            value={docRef}
            onChange={(e) => setDocRef(e.target.value)}
            placeholder="Masked Document ID or Certificate Ref"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={verNotes}
          onChange={(e) => setVerNotes(e.target.value)}
          placeholder="Optional verification notes..."
          className="w-full rounded-xl border border-slate-200 p-3 text-sm"
        />

        {verStatusMsg && (
          <p className="rounded-xl bg-blue-50 p-3 text-xs font-semibold text-blue-800">
            {verStatusMsg}
          </p>
        )}

        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
        >
          Submit Verification Request
        </button>
      </form>
    </PortalShell>
  );
}
