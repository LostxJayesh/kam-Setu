import React from "react";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
      <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        KAAM-SETU respects worker and customer privacy. Workers explicitly control whether their
        profile is public or private and whether their phone number or email address is displayed on
        their public profile.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        Identity verification references submitted for trust badges are strictly restricted to
        authorized platform administrators and are never exposed through public profiles or QR codes.
      </p>
    </div>
  );
}
