import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { fetchHealthStatus } from "@/api/health/health.api";
import { healthKeys } from "@/api/health/health.keys";
import { useAuthStore } from "@/store/auth.store";

export function BrandMark() {
  return (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 4 7-9" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7h4v4" />
      </svg>
    </span>
  );
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";
  const user = useAuthStore((s) => s.user);

  const { data: health } = useQuery({
    queryKey: healthKeys.status(),
    queryFn: fetchHealthStatus,
    staleTime: 60_000,
  });

  const navItems = [
    { label: "Why Computer", href: "/#why-computer" },
    { label: "Modes", href: "/#modes" },
    { label: "For Schools", href: "/#schools" },
    { label: "Pricing", href: "/#pricing" },
  ];

  const statusTone =
    health?.status === "ok"
      ? "bg-emerald-500"
      : health?.status === "degraded"
        ? "bg-amber-500"
        : health
          ? "bg-rose-500"
          : "bg-slate-400";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#fafaf7]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark />
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-950">
                SmartScorers
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Class 10 Mastery Platform
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition hover:text-indigo-600"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/status"
              className={`inline-flex items-center gap-1.5 transition hover:text-indigo-600 ${
                !isHome ? "font-semibold text-indigo-600" : ""
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${statusTone}`} />
              System Status
            </Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to={user ? "/dashboard" : "/login"}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:border-indigo-400 hover:text-indigo-600"
            >
              {user ? `${user.firstName} (Role)` : "Login"}
            </Link>
            <a
              href="/#pricing"
              className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600"
            >
              Start at ₹49
            </a>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-1"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/status"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2 py-1"
              >
                <span className={`h-2 w-2 rounded-full ${statusTone}`} />
                System Status
              </Link>
              <Link
                to={user ? "/dashboard" : "/login"}
                onClick={() => setMobileOpen(false)}
                className="py-1 font-semibold text-indigo-600"
              >
                {user ? `${user.firstName} (Permissions)` : "Login Portals"}
              </Link>
              <a
                href="/#pricing"
                onClick={() => setMobileOpen(false)}
                className="mt-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-center font-semibold text-white"
              >
                Start at ₹49
              </a>
            </div>
          </div>
        )}
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-8 text-sm text-slate-600 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="font-semibold text-slate-900">SmartScorers</p>
              <p className="text-xs text-slate-500">
                Unit-level mastery, live duels & proctored assessments.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            <a href="/#why-computer" className="hover:text-indigo-600">
              Why Computer
            </a>
            <a href="/#modes" className="hover:text-indigo-600">
              Practice & Arenas
            </a>
            <a href="/#schools" className="hover:text-indigo-600">
              For Schools
            </a>
            <a href="/#pricing" className="hover:text-indigo-600">
              Pricing
            </a>
            <Link
              to="/status"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
            >
              <span className={`h-2 w-2 rounded-full ${statusTone}`} />
              {health?.status === "ok"
                ? "Systems Operational"
                : health?.status === "degraded"
                  ? "Degraded"
                  : "System Status"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
