"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Eye,
  Flag,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  Star,
} from "lucide-react";
import { AvailabilityBadge, VerificationBadge } from "@/components/Badges";
import { QrCard } from "@/components/QrCard";
import { useApp } from "@/components/AppProvider";
import type { Job, PortfolioProject, Review, WorkerProfile } from "@/types";

export default function PublicWorkerProfilePage({
  params,
}: {
  params: Promise<{ workerCode: string }>;
}) {
  const { workerCode } = use(params);
  const { user } = useApp();

  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioProject[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Enquiry state
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryError, setEnquiryError] = useState("");

  // Review state (only for customers with completed job)
  const [completedJobs, setCompletedJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");

  // Save & Report
  const [isSaved, setIsSaved] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading information");
  const [reportSent, setReportSent] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/workers/${encodeURIComponent(workerCode)}`);
      if (!res.ok) {
        setNotFound(true);
        return;
      }
      const data = (await res.json()) as {
        worker: WorkerProfile;
        portfolio: PortfolioProject[];
        reviews: Review[];
      };
      setWorker(data.worker);
      setPortfolio(data.portfolio || []);
      setReviews(data.reviews || []);
    } finally {
      setLoading(false);
    }
  }, [workerCode]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (user?.role === "customer" && worker) {
      fetch("/api/saved-workers")
        .then((r) => r.json())
        .then((d: { workers?: WorkerProfile[] }) => {
          setIsSaved((d.workers || []).some((w) => w.id === worker.id));
        })
        .catch(() => {});

      fetch("/api/jobs?mine=true")
        .then((r) => r.json())
        .then((d: { jobs?: Job[] }) => {
          const done = (d.jobs || []).filter((j) => j.status === "completed");
          setCompletedJobs(done);
          if (done.length > 0) setSelectedJobId(done[0].id);
        })
        .catch(() => {});
    }
  }, [user, worker]);

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker) return;
    setEnquiryError("");
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worker_id: worker.id, subject, message }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setEnquiryError(data.error || "Could not send enquiry.");
    } else {
      setEnquirySent(true);
      setSubject("");
      setMessage("");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker || !selectedJobId) return;
    setReviewMsg("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        worker_id: worker.id,
        job_id: selectedJobId,
        rating,
        review_text: reviewText,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setReviewMsg(data.error || "Could not submit review.");
    } else {
      setReviewMsg("Review submitted successfully!");
      setReviewText("");
      await loadProfile();
    }
  };

  const toggleSave = async () => {
    if (!worker || user?.role !== "customer") return;
    if (isSaved) {
      await fetch(`/api/saved-workers?worker_id=${encodeURIComponent(worker.id)}`, {
        method: "DELETE",
      });
      setIsSaved(false);
    } else {
      await fetch("/api/saved-workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worker_id: worker.id }),
      });
      setIsSaved(true);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker) return;
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_type: "worker",
        target_id: worker.worker_id,
        reason: reportReason,
      }),
    });
    setReportSent(true);
    setReportOpen(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
        Loading worker identity...
      </div>
    );
  }

  if (notFound || !worker) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">Worker Profile Not Available</h1>
        <p className="mt-2 text-sm text-slate-600">
          This worker profile does not exist or has been set to private by the worker.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Identity Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <img
              src={
                worker.profile_image ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.full_name)}&background=1d4ed8&color=fff`
              }
              alt={worker.full_name}
              className="h-24 w-24 rounded-3xl object-cover border border-slate-200 bg-blue-50 shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-mono font-bold text-blue-800">
                  {worker.worker_id}
                </span>
                <VerificationBadge status={worker.verification_status} />
                <AvailabilityBadge availability={worker.availability} />
              </div>

              <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
                {worker.full_name}
              </h1>
              <p className="text-base font-bold text-blue-700">
                {worker.profession} • {worker.preferred_work_type}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {worker.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-slate-400" />
                  {worker.experience_years} years experience
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-slate-400" />
                  {worker.profile_views} views
                </span>
              </div>

              {worker.preferred_areas && (
                <p className="mt-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Preferred Areas:</span>{" "}
                  {worker.preferred_areas}
                </p>
              )}
            </div>
          </div>

          {/* Actions & Rating */}
          <div className="flex flex-col items-start md:items-end gap-3">
            {worker.review_count > 0 && (
              <div className="rounded-2xl bg-amber-50 px-4 py-2 text-right">
                <div className="flex items-center gap-1.5 text-lg font-extrabold text-amber-900">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <span>{worker.rating_avg} / 5</span>
                </div>
                <p className="text-xs text-amber-700">
                  {worker.review_count} verified {worker.review_count === 1 ? "review" : "reviews"}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {user?.role === "customer" && (
                <button
                  type="button"
                  onClick={toggleSave}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold ${
                    isSaved
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? "fill-blue-700" : ""}`} />
                  {isSaved ? "Saved" : "Save Worker"}
                </button>
              )}

              {user && (
                <button
                  type="button"
                  onClick={() => setReportOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bio & Contact Privacy */}
        {worker.bio && (
          <p className="mt-5 border-t border-slate-100 pt-5 text-sm text-slate-700 leading-relaxed">
            {worker.bio}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {worker.phone && (
            <span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2 font-semibold text-slate-800">
              <Phone className="h-4 w-4 text-blue-700" />
              {worker.phone}
            </span>
          )}
          {worker.email && (
            <span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2 font-semibold text-slate-800">
              <Mail className="h-4 w-4 text-blue-700" />
              {worker.email}
            </span>
          )}
        </div>

        {/* Skills */}
        {worker.skills.length > 0 && (
          <div className="mt-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Verified Skills & Specializations
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {worker.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {reportOpen && (
          <form onSubmit={handleReport} className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 flex flex-wrap items-center gap-3">
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option>Misleading information</option>
              <option>Suspicious activity / Spam</option>
              <option>Unprofessional conduct</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white"
            >
              Submit Report
            </button>
          </form>
        )}
        {reportSent && (
          <p className="mt-3 text-xs font-semibold text-emerald-700">
            Report logged for admin review. Thank you for keeping KAAM-SETU safe.
          </p>
        )}
      </div>

      {/* Work Portfolio */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-900">
            Work Portfolio & Completed Projects ({portfolio.length})
          </h2>
        </div>

        {portfolio.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No portfolio projects uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {portfolio.map((proj) => (
              <div
                key={proj.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {proj.media_urls[0] && (
                  <img
                    src={proj.media_urls[0]}
                    alt={proj.title}
                    loading="lazy"
                    className="h-52 w-full object-cover bg-slate-100"
                  />
                )}
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                      {proj.category}
                    </span>
                    <span className="text-xs text-slate-500">{proj.completion_date}</span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold text-slate-900">{proj.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{proj.description}</p>
                  {proj.location && (
                    <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {proj.location}
                    </p>
                  )}

                  {(proj.before_image || proj.after_image) && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {proj.before_image && (
                        <div>
                          <p className="text-[11px] font-bold uppercase text-slate-500 mb-1">Before</p>
                          <img
                            src={proj.before_image}
                            alt={`Before ${proj.title}`}
                            loading="lazy"
                            className="h-24 w-full rounded-xl object-cover border border-slate-200"
                          />
                        </div>
                      )}
                      {proj.after_image && (
                        <div>
                          <p className="text-[11px] font-bold uppercase text-emerald-700 mb-1">After</p>
                          <img
                            src={proj.after_image}
                            alt={`After ${proj.title}`}
                            loading="lazy"
                            className="h-24 w-full rounded-xl object-cover border border-emerald-200"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* QR Identity */}
      <QrCard worker={worker} />

      {/* Hiring Enquiry + Reviews Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Direct Hiring Enquiry */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">Send Hiring Enquiry</h2>
          <p className="mt-1 text-xs text-slate-500">
            Contact {worker.full_name} directly with your work requirement
          </p>

          {user?.role === "customer" ? (
            <form onSubmit={handleEnquiry} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g. Home wiring inspection needed)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe location, expected date, and work details..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              {enquiryError && <p className="text-xs text-rose-700">{enquiryError}</p>}
              {enquirySent && (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Enquiry sent to {worker.full_name}!
                </p>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
              >
                <Send className="h-4 w-4" />
                Send Enquiry
              </button>
            </form>
          ) : (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Sign in as a Customer to send direct hiring enquiries.
            </p>
          )}
        </div>

        {/* Verified Reviews */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">
            Customer Feedback ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No verified customer reviews yet.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{rev.customer_name}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rev.rating}/5
                    </span>
                  </div>
                  {rev.job_title && (
                    <p className="text-[11px] font-medium text-blue-700 mt-0.5">
                      Completed Job: {rev.job_title}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-slate-700">{rev.review_text}</p>
                </div>
              ))}
            </div>
          )}

          {user?.role === "customer" && completedJobs.length > 0 && (
            <form onSubmit={handleReviewSubmit} className="mt-5 border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Leave Review for Completed Job
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  {completedJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with work quality and punctuality..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              {reviewMsg && <p className="text-xs font-semibold text-blue-700">{reviewMsg}</p>}
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                Submit Verified Review
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
