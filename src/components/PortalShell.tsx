"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { UserRole } from "@/types";

export interface PortalNavItem {
  href: string;
  label: string;
}

export function PortalShell({
  allowedRoles,
  title,
  navItems,
  children,
}: {
  allowedRoles: UserRole[];
  title: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}) {
  const { user, loadingAuth } = useApp();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loadingAuth && !user) {
      router.replace("/login");
    }
  }, [loadingAuth, user, router]);

  if (loadingAuth) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
        <span>Verifying session...</span>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your account role ({user.role}) does not have permission to access this portal.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar / Top Nav on mobile */}
        <aside className="no-print lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              {title}
            </p>
            <nav className="mt-3 flex flex-row lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "bg-blue-700 text-white shadow-sm"
                        : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Content */}
        <div className="lg:col-span-9 space-y-6">{children}</div>
      </div>
    </div>
  );
}

export const WORKER_NAV: PortalNavItem[] = [
  { href: "/worker", label: "Dashboard" },
  { href: "/worker/onboarding", label: "Voice & Guided Setup" },
  { href: "/worker/profile", label: "My & Edit Profile" },
  { href: "/worker/portfolio", label: "My Portfolio" },
  { href: "/worker/applications", label: "My Applications" },
  { href: "/worker/qr", label: "My QR Identity" },
  { href: "/worker/notifications", label: "Notifications" },
  { href: "/worker/settings", label: "Settings" },
];

export const CUSTOMER_NAV: PortalNavItem[] = [
  { href: "/customer", label: "Dashboard" },
  { href: "/customer/post-job", label: "Post a Job" },
  { href: "/customer/jobs", label: "My Posted Jobs" },
  { href: "/customer/applications", label: "Job Applications" },
  { href: "/customer/saved", label: "Saved Workers" },
  { href: "/customer/notifications", label: "Notifications" },
  { href: "/customer/settings", label: "Settings" },
];
