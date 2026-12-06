"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Camera,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { WorkerCard } from "@/components/WorkerCard";
import { AiMatcher } from "@/components/AiMatcher";
import { PROFESSIONS } from "@/lib/constants";
import type { Job, WorkerProfile } from "@/types";

export default function HomePage() {
  const { t, user } = useApp();
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchProf, setSearchProf] = useState("all");

  useEffect(() => {
    fetch("/api/workers?limit=6")
      .then((r) => r.json())
      .then((d: { workers?: WorkerProfile[] }) => setWorkers(d.workers || []))
      .catch(() => {});

    fetch("/api/jobs?limit=4")
      .then((r) => r.json())
      .then((d: { jobs?: Job[] }) => setJobs(d.jobs || []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-blue-100 backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                {t("heroBadge")}
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
                {t("heroTitle")}
              </h1>
              <p className="mt-4 max-w-2xl text-base sm:text-lg text-blue-100 leading-relaxed">
                {t("heroDesc")}
              </p>

              {/* Quick Search Bar */}
              <form
                action="/workers"
                method="GET"
                className="mt-7 flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white p-2 shadow-xl"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    name="q"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search electrician, plumber, Pune, wiring..."
                    className="w-full rounded-xl py-3 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <select
                  name="profession"
                  value={searchProf}
                  onChange={(e) => setSearchProf(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="all">All Professions</option>
                  {PROFESSIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800 transition"
                >
                  Search
                </button>
              </form>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={user?.role === "worker" ? "/worker" : "/register?role=worker"}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-sm hover:bg-blue-50"
                >
                  {t("ctaWorker")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={user?.role === "customer" ? "/customer/post-job" : "/register?role=customer"}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-blue-600/40 px-5 py-3 text-sm font-bold text-white hover:bg-blue-600/60"
                >
                  {t("ctaPostJob")}
                </Link>
              </div>
            </div>

            {/* Digital Identity Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                    SAMPLE WORKER QR IDENTITY
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <BadgeCheck className="h-4 w-4" /> Verified
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-700 text-xl font-extrabold text-white">
                    RD
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">Rahul Deshmukh</h3>
                    <p className="text-sm font-semibold text-blue-700">Electrician • 8 yrs exp</p>
                    <p className="text-xs text-slate-500">Kothrud, Pune • worker-12345</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-lg font-extrabold text-blue-900">5.0 ★</p>
                    <p className="text-[11px] text-slate-500">Rating</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-blue-900">2+</p>
                    <p className="text-[11px] text-slate-500">Projects</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-blue-900">QR ID</p>
                    <p className="text-[11px] text-slate-500">Scan & Verify</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <Link
                    href="/workers/worker-12345"
                    className="flex-1 rounded-xl bg-blue-700 py-2.5 text-center text-sm font-bold text-white hover:bg-blue-800"
                  >
                    Inspect Live Profile
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Demo Login
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t("howItWorks")}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            More than a job board — a complete digital identity & trust ecosystem
          </p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Users,
              title: "1. Digital Identity",
              desc: "Workers build a structured profile with skills, years of experience, and availability — including voice input in Marathi, Hindi & English.",
            },
            {
              icon: Camera,
              title: "2. Visual Portfolio",
              desc: "Showcase real completed projects with photos, categories, and before-and-after work evidence.",
            },
            {
              icon: QrCode,
              title: "3. Instant QR Card",
              desc: "Every worker gets a unique kaamsetu.in QR code to share on WhatsApp or print on physical ID cards.",
            },
            {
              icon: Briefcase,
              title: "4. Verified Hiring",
              desc: "Customers search, filter, post jobs, hire directly, and leave verified reviews after job completion.",
            },
          ].map((step) => (
            <div
              key={step.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI Matcher */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <AiMatcher />
      </div>

      {/* Featured Workers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t("featuredWorkers")}</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Browse real portfolios, ratings, and verification badges
            </p>
          </div>
          <Link
            href="/workers"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-800"
          >
            View All Workers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((w) => (
            <WorkerCard key={w.id} worker={w} />
          ))}
        </div>
      </section>

      {/* Latest Jobs */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t("latestJobs")}</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Direct local jobs posted by homeowners, contractors, and businesses
            </p>
          </div>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-800"
          >
            {t("ctaExploreJobs")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                    {job.profession}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{job.duration}</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{job.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{job.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {job.location}
                  </span>
                  <span className="font-semibold text-emerald-700">
                    ₹{job.budget_min.toLocaleString("en-IN")} – ₹
                    {job.budget_max.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Posted by {job.customer_name || "Customer"}
                </span>
                <Link
                  href={`/jobs/${job.id}`}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
