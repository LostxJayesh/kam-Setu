import React from "react";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
      <h1 className="text-3xl font-extrabold text-slate-900">Terms and Conditions</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        By using KAAM-SETU, workers and customers agree to provide truthful skill, project, and job
        information. Fraudulent profiles, fake reviews, or misuse of contact details may result in
        account suspension by platform administrators.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        Customer ratings and reviews are only permitted for completed jobs where the worker was
        formally selected through the platform.
      </p>
    </div>
  );
}
