"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Briefcase, MapPin, Star } from "lucide-react";
import { AvailabilityBadge, VerificationBadge } from "@/components/Badges";
import type { WorkerProfile } from "@/types";

interface WorkerCardProps {
  worker: WorkerProfile;
  isSaved?: boolean;
  onToggleSave?: (workerId: string) => void;
  matchReasons?: string[];
}

export function WorkerCard({
  worker,
  isSaved,
  onToggleSave,
  matchReasons,
}: WorkerCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src={
                worker.profile_image ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.full_name)}&background=1d4ed8&color=fff`
              }
              alt={worker.full_name}
              className="h-14 w-14 rounded-2xl object-cover border border-slate-200 bg-blue-50 shrink-0"
            />
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-tight">
                {worker.full_name}
              </h3>
              <p className="text-sm font-semibold text-blue-700">{worker.profession || "Skilled Worker"}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">{worker.worker_id}</p>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(worker.id)}
              aria-label={isSaved ? "Remove saved worker" : "Save worker"}
              className={`rounded-xl border p-2 transition ${
                isSaved
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? "fill-blue-700" : ""}`} />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VerificationBadge status={worker.verification_status} />
          <AvailabilityBadge availability={worker.availability} />
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{worker.location || "India"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{worker.experience_years} yrs exp</span>
          </div>
        </div>

        {worker.review_count > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{worker.rating_avg}</span>
            <span className="font-normal text-slate-500">
              ({worker.review_count} {worker.review_count === 1 ? "review" : "reviews"})
            </span>
            <span className="text-slate-300">•</span>
            <span className="font-normal text-slate-500">{worker.project_count} projects</span>
          </div>
        )}

        {worker.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {worker.skills.slice(0, 3).map((sk) => (
              <span
                key={sk}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {sk}
              </span>
            ))}
            {worker.skills.length > 3 && (
              <span className="rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-500">
                +{worker.skills.length - 3}
              </span>
            )}
          </div>
        )}

        {matchReasons && matchReasons.length > 0 && (
          <div className="mt-3 rounded-xl bg-blue-50/70 p-2.5 text-xs text-blue-900">
            <span className="font-semibold">Why matched:</span> {matchReasons.join(" • ")}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <Link
          href={`/workers/${worker.worker_id}`}
          className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
        >
          View Public Profile
        </Link>
      </div>
    </div>
  );
}
