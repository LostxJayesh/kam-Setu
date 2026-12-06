"use client";

import React from "react";
import Link from "next/link";
import { Hammer } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="no-print border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-white">
                <Hammer className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold text-blue-900">{t("brand")}</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-blue-700">{t("tagline")}</p>
            <p className="mt-1.5 max-w-md text-sm text-slate-600">{t("footerNote")}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/workers" className="hover:text-blue-700">
                  {t("navWorkers")}
                </Link>
              </li>
              <li>
                <Link href="/jobs" className="hover:text-blue-700">
                  {t("navJobs")}
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-blue-700">
                  {t("ctaWorker")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-blue-700">
                  {t("navAbout")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Trust & Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/contact" className="hover:text-blue-700">
                  {t("navContact")}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-blue-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-blue-700">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} KAAM-SETU. {t("subTagline")}</p>
          <p>English • हिंदी • मराठी</p>
        </div>
      </div>
    </footer>
  );
}
