"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone } from "lucide-react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Contact KAAM-SETU</h1>
          <p className="mt-2 text-sm text-slate-600">
            Questions about worker onboarding, verification, or contractor partnerships? Reach out to our team.
          </p>
          <div className="mt-6 space-y-4 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-blue-700" />
              <span>support@kaamsetu.in</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-blue-700" />
              <span>+91 20 4000 1234 (Mon–Sat, 9 AM – 7 PM)</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-blue-700" />
              <span>Pune, Maharashtra, India</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">Message Received</h2>
              <p className="mt-1 text-sm text-slate-600">
                Thank you for contacting KAAM-SETU. Our support team will respond shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-semibold text-slate-700">Your Name</label>
                <input
                  required
                  type="text"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Email or Phone</label>
                <input
                  required
                  type="text"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Message</label>
                <textarea
                  required
                  rows={4}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
