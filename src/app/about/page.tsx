import React from "react";
import Link from "next/link";
import { BadgeCheck, QrCode, ShieldCheck, Sparkles } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-10">
      <div className="rounded-3xl bg-blue-900 p-8 sm:p-12 text-white">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-200">About KAAM-SETU</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold">
          Har Hunar Ki Pehchaan. Har Worker Ko Kaam.
        </h1>
        <p className="mt-4 text-blue-100 text-base leading-relaxed max-w-3xl">
          Millions of skilled and semi-skilled workers across India possess decades of hands-on
          talent yet remain invisible online, relying purely on word-of-mouth or middlemen.
          KAAM-SETU gives every worker a verified digital identity, a visual portfolio of
          completed work, a scannable QR card, and direct access to opportunities.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {[
          {
            icon: QrCode,
            title: "Portable QR Identity",
            desc: "Every registered worker gets a unique public URL and downloadable QR code card that customers can scan anytime to inspect real skills and past projects.",
          },
          {
            icon: BadgeCheck,
            title: "Verified Work & Genuine Reviews",
            desc: "Verified badges are granted only after admin inspection, and customer reviews are strictly tied to completed jobs.",
          },
          {
            icon: Sparkles,
            title: "Inclusive AI & Voice Accessibility",
            desc: "Workers can speak in Marathi, Hindi, or English to create their profile, while customers can describe requirements in natural language.",
          },
          {
            icon: ShieldCheck,
            title: "Privacy-First Design",
            desc: "Workers control whether their phone number, email, and profile are public. Sensitive verification documents are never exposed via QR codes.",
          },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <card.icon className="h-6 w-6 text-blue-700" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">{card.title}</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="text-center">
        <Link
          href="/workers"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
        >
          Explore Skilled Workers
        </Link>
      </div>
    </div>
  );
}
