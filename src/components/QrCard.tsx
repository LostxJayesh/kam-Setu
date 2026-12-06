"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, ExternalLink, Printer, QrCode } from "lucide-react";
import Link from "next/link";
import { VerificationBadge } from "@/components/Badges";
import type { WorkerProfile } from "@/types";

export function QrCard({ worker }: { worker: WorkerProfile }) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [profileUrl, setProfileUrl] = useState<string>(`/workers/${worker.worker_id}`);

  useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://kaamsetu.in";
    const fullUrl = `${origin}/workers/${worker.worker_id}`;
    setProfileUrl(fullUrl);
    QRCode.toDataURL(fullUrl, {
      width: 280,
      margin: 2,
      color: { dark: "#1e3a8a", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [worker.worker_id]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${worker.worker_id}-kaamsetu-qr.png`;
    link.click();
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="flex flex-col items-center rounded-2xl border-2 border-blue-100 bg-blue-50/40 p-4">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR Code for ${worker.full_name}`}
              className="h-44 w-44 rounded-xl bg-white p-2 shadow-sm"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center rounded-xl bg-white">
              <QrCode className="h-12 w-12 text-blue-400 animate-pulse" />
            </div>
          )}
          <span className="mt-2 font-mono text-xs font-bold text-blue-900">
            {worker.worker_id}
          </span>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            KAAM-SETU DIGITAL WORKER ID
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{worker.full_name}</h2>
          <p className="text-base font-semibold text-blue-700">{worker.profession}</p>
          <p className="mt-1 text-sm text-slate-600">
            {worker.location} • {worker.experience_years} yrs experience
          </p>
          <div className="mt-2 flex justify-center sm:justify-start">
            <VerificationBadge status={worker.verification_status} />
          </div>

          <p className="mt-3 text-xs text-slate-500 break-all">
            Public Profile Link:{" "}
            <Link href={`/workers/${worker.worker_id}`} className="font-medium text-blue-700 underline">
              {profileUrl}
            </Link>
          </p>

          <div className="no-print mt-5 flex flex-wrap justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <Download className="h-4 w-4" />
              Download QR Image
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print ID Card
            </button>
            <Link
              href={`/workers/${worker.worker_id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100"
            >
              <ExternalLink className="h-4 w-4" />
              Preview Public Page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
