import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { createBrowserRouter, Link } from "react-router";
import type { ServiceCheckStatus } from "@smartscorers/shared";
import { fetchHealthStatus } from "@/api/health/health.api";
import { healthKeys } from "@/api/health/health.keys";
import { AppShell } from "@/components/layout/AppShell";
import { env } from "@/config/env";

const LazyPortalChooserView = lazy(() =>
  import("@/features/auth/components/PortalChooserView").then((m) => ({
    default: m.PortalChooserView,
  })),
);
const LazyPortalLoginView = lazy(() =>
  import("@/features/auth/components/PortalLoginView").then((m) => ({
    default: m.PortalLoginView,
  })),
);
const LazyRegisterStudentView = lazy(() =>
  import("@/features/auth/components/RegisterStudentView").then((m) => ({
    default: m.RegisterStudentView,
  })),
);
const LazyRolePermissionsDashboard = lazy(() =>
  import("@/features/auth/components/RolePermissionsDashboard").then((m) => ({
    default: m.RolePermissionsDashboard,
  })),
);
const LazyProtectedRoute = lazy(() =>
  import("@/features/auth/components/ProtectedRoute").then((m) => ({
    default: m.ProtectedRoute,
  })),
);
const LazyGuestRoute = lazy(() =>
  import("@/features/auth/components/GuestRoute").then((m) => ({
    default: m.GuestRoute,
  })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs font-medium text-slate-500 shadow-xs">
        Loading view...
      </div>
    </div>
  );
}

function withRouteSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{node}</Suspense>;
}

interface PreviewUnit {
  id: string;
  chapter: string;
  unit: string;
  mastery: number;
  tag: "Weak Area" | "Improving" | "Strong";
  recommendation: string;
}

const PREVIEW_UNITS: PreviewUnit[] = [
  {
    id: "net",
    chapter: "Ch. 3 · Networking",
    unit: "TCP/IP, DNS & Protocols",
    mastery: 44,
    tag: "Weak Area",
    recommendation: "Next Best Practice: 10-question targeted protocol drill",
  },
  {
    id: "html",
    chapter: "Ch. 5 · Web Basics",
    unit: "HTML Tables, Forms & Attributes",
    mastery: 68,
    tag: "Improving",
    recommendation: "Review 4 commonly missed attribute questions",
  },
  {
    id: "cyber",
    chapter: "Ch. 7 · Cyber Ethics",
    unit: "Digital Footprints & Open Source",
    mastery: 89,
    tag: "Strong",
    recommendation: "Ready for 1v1 Duel or Timed Survival round",
  },
];

function HeroPreviewCard() {
  const [tab, setTab] = useState<"mastery" | "proctor">("mastery");
  const [selectedUnitId, setSelectedUnitId] = useState<string>("net");

  const activeUnit = PREVIEW_UNITS.find((u) => u.id === selectedUnitId) ?? PREVIEW_UNITS[0];

  return (
    <div className="relative rounded-2xl border border-slate-200/90 bg-slate-950 p-5 text-slate-100 shadow-2xl shadow-indigo-950/15 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="text-xs font-semibold tracking-wide text-slate-300 uppercase">
            Live Product Preview
          </span>
        </div>

        <div className="inline-flex rounded-lg bg-slate-900 p-1 ring-1 ring-slate-800">
          <button
            type="button"
            onClick={() => setTab("mastery")}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              tab === "mastery"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Weak-Area Engine
          </button>
          <button
            type="button"
            onClick={() => setTab("proctor")}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              tab === "proctor"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Graded Proctoring
          </button>
        </div>
      </div>

      {tab === "mastery" ? (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Subject · Class 10</p>
              <p className="text-base font-semibold text-white">Computer Applications</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Readiness Score</p>
              <p className="text-lg font-bold text-emerald-400 tabular-nums">67% → 88%</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {PREVIEW_UNITS.map((item) => {
              const selected = item.id === activeUnit?.id;
              const barColor =
                item.mastery < 55
                  ? "bg-rose-500"
                  : item.mastery < 80
                    ? "bg-amber-400"
                    : "bg-emerald-400";
              const pillColor =
                item.mastery < 55
                  ? "bg-rose-500/15 text-rose-300"
                  : item.mastery < 80
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-emerald-500/15 text-emerald-300";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedUnitId(item.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? "border-indigo-500/70 bg-slate-900"
                      : "border-slate-800/80 bg-slate-900/40 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-slate-400">{item.chapter}</p>
                      <p className="text-sm font-medium text-slate-100">{item.unit}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${pillColor}`}>
                        {item.tag}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums">
                        {item.mastery}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${item.mastery}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {activeUnit && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Recommended Action
                </p>
                <p className="mt-0.5 text-xs text-slate-200">{activeUnit.recommendation}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  toast.success(`Sample drill queued for "${activeUnit.unit}"`)
                }
                className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                Drill Unit
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Graded Mode · Browser-Only AI</p>
              <p className="text-base font-semibold text-white">Fair Exam Guardrails</p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              No Video Streaming
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              { label: "Face Presence", status: "Active · On-Device" },
              { label: "Gaze & Multiple Faces", status: "Flagged Only" },
              { label: "Tab / Fullscreen Exit", status: "Event Logged" },
              { label: "Review Policy", status: "Human Review Only" },
            ].map((check) => (
              <div
                key={check.label}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
              >
                <p className="font-medium text-slate-200">{check.label}</p>
                <p className="mt-1 text-[11px] text-emerald-400">{check.status}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 text-xs text-slate-300">
            <p className="font-semibold text-white">Zero Auto-Fail Guarantee</p>
            <p className="mt-1 leading-relaxed text-slate-400">
              Practice drills and 1v1 duels never load proctoring. Only graded tournaments and
              institute tests emit lightweight browser signals for faculty review, with expiring
              snapshots.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function HomeLandingPage() {
  const handleSelectPlan = (planName: string) => {
    toast.success(`${planName} selected — sign-up and Razorpay checkout open at launch.`);
  };

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-96 bg-gradient-to-b from-indigo-100/70 via-amber-50/40 to-transparent"
        />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
              Launching First for Class 10 · Computer
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.1]">
              Stop losing easy marks in{" "}
              <span className="text-indigo-600">Class 10 Computer.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Students work hard on Maths and Science, underestimate the Computer paper, and drop
              precious board percentage. SmartScorers tracks mastery down to every unit, fixes weak
              spots automatically, and turns revision into live battles.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#pricing"
                className="rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500"
              >
                Unlock Computer for ₹49
              </a>
              <a
                href="#modes"
                className="rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                Explore Practice & Duels
              </a>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
              <div>
                <dt className="text-xs font-medium text-slate-500">Launch Price</dt>
                <dd className="mt-1 text-xl font-bold text-slate-950 tabular-nums">₹49</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Unit Mastery</dt>
                <dd className="mt-1 text-xl font-bold text-slate-950">Every Attempt</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Group Rooms</dt>
                <dd className="mt-1 text-xl font-bold text-slate-950 tabular-nums">Up to 8</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <HeroPreviewCard />
          </div>
        </div>
      </section>

      {/* Why Computer First */}
      <section id="why-computer" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Why SmartScorers Exists
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Built around the paper students underestimate most
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Generic question banks dump 500 random MCQs. SmartScorers measures exact unit mastery
            after every quiz so you spend time only where marks are actually leaking.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Pinpoint Weak Units Instantly",
              desc: "After every attempt, your per-unit mastery score updates in real time and queues a focused 'Next Best Practice' list.",
            },
            {
              step: "02",
              title: "Built for Focus, Not Fluff",
              desc: "Clean chapter → unit → MCQ structure crafted for Class 10 Computer first, expanding to every board subject seamlessly.",
            },
            {
              step: "03",
              title: "Practice vs. Graded Separation",
              desc: "Practice freely in drills and friend duels with zero webcam checks. Proctoring loads only when sitting a graded exam.",
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 font-mono text-xs font-bold text-indigo-700">
                {card.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-950">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Practice vs Graded Modes */}
      <section id="modes" className="border-y border-slate-200/80 bg-white py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Practice & Arenas
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Learn fast in practice. Prove it in live arenas.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-[#fafaf7] p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  Unproctored · Daily Practice
                </span>
                <span className="text-xs font-medium text-slate-500">Zero Camera Needed</span>
              </div>
              <h3 className="mt-4 text-2xl font-bold text-slate-950">Practice & Social Modes</h3>
              <p className="mt-2 text-sm text-slate-600">
                Build daily momentum with streaks, XP, badges, and real-time friend battles.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                {[
                  "Daily 3-Level Quiz for quick 10-minute consistency",
                  "Custom chapter & unit drills targeting weak scores",
                  "Timed & Survival modes to build exam speed",
                  "Real-time 1v1 Duels & 8-player Group Rooms via 5-char codes",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-900 bg-slate-950 p-7 text-slate-100">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
                  Proctored · Graded Events
                </span>
                <span className="text-xs font-medium text-slate-400">On-Device Browser AI</span>
              </div>
              <h3 className="mt-4 text-2xl font-bold text-white">Tournaments & Mock Exams</h3>
              <p className="mt-2 text-sm text-slate-400">
                High-integrity leaderboards and institute tests without heavy video uploads.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {[
                  "Live Tournaments & Boss Fights with instant leaderboards",
                  "In-browser face, gaze & tab-switch detection (never streams video)",
                  "Flagged attempts go to human faculty review — never auto-failed",
                  "Expiring evidence snapshots stored with privacy-first retention",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* For Schools & Institutes */}
      <section id="schools" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="grid items-center gap-10 rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 text-white sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">
              For Schools & Coaching Institutes
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Multi-tenant from day one, isolated down to the database row.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              Run your own school or institute workspace with custom question banks, granular role +
              per-user permissions, cohort weak-unit reports, and a proctoring review queue.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleSelectPlan("School / Institute Inquiry")}
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-indigo-100"
              >
                Request School Access
              </button>
              <Link
                to="/status"
                className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                View Live Infrastructure Status
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            {[
              { title: "Tenant Isolation", body: "PostgreSQL Row-Level Security on every table." },
              { title: "Granular Access", body: "Roles, permission sets & per-user overrides." },
              { title: "Cohort Heatmaps", body: "Spot hardest chapters before board mocks." },
              { title: "Audit Trail", body: "Every sensitive action logged cleanly." },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Simple Launch Pricing
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Start with Class 10 Computer for less than a notebook
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
            No bloated subscriptions. Unlock the subject you need, drill your weak chapters, and
            track your readiness up to exam day.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="relative flex flex-col justify-between rounded-2xl border-2 border-indigo-600 bg-white p-7 shadow-xl shadow-indigo-600/10">
            <div>
              <span className="inline-block rounded-full bg-indigo-600 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                Launch Special
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-950">Class 10 Computer</h3>
              <p className="mt-1 text-sm text-slate-600">
                Complete chapter & unit mastery pack for the Computer paper.
              </p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-slate-950 tabular-nums">₹49</span>
                <span className="text-sm text-slate-500">/ subject</span>
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                <li>• Per-unit weak-area & Next Best Practice</li>
                <li>• Daily 3-level quiz, Timed & Survival modes</li>
                <li>• 1v1 Duels & 8-player Group Rooms</li>
                <li>• XP, badges & leaderboard progress</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => handleSelectPlan("Class 10 Computer (₹49)")}
              className="mt-8 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              Get Computer Pass — ₹49
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7">
            <div>
              <span className="inline-block rounded-full bg-slate-100 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700">
                Single Subject
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-950">Any Other Subject</h3>
              <p className="mt-1 text-sm text-slate-600">
                Unlock any upcoming Class 10 subject individually as it launches.
              </p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-slate-950 tabular-nums">₹100</span>
                <span className="text-sm text-slate-500">/ subject</span>
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                <li>• Full chapter, unit & MCQ bank</li>
                <li>• Real-time mastery score engine</li>
                <li>• Practice drills, duels & group rooms</li>
                <li>• Tournament & mock test access</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => handleSelectPlan("Single Subject Pass (₹100)")}
              className="mt-8 w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-900 transition hover:border-indigo-400 hover:text-indigo-700"
            >
              Choose Single Subject — ₹100
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7">
            <div>
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                Institutes & Schools
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-950">Multi-Tenant Workspace</h3>
              <p className="mt-1 text-sm text-slate-600">
                Dedicated tenant portal for schools, tuition batches & mock exams.
              </p>
              <p className="mt-5 text-3xl font-extrabold text-slate-950">Custom</p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                <li>• Isolated tenant data + role overrides</li>
                <li>• Proctored institute exams & tournaments</li>
                <li>• Flagged-attempt human review queue</li>
                <li>• Cohort weak-chapter analytics & audit logs</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => handleSelectPlan("Multi-Tenant School Plan")}
              className="mt-8 w-full rounded-xl bg-slate-950 py-3 text-sm font-semibold text-white transition hover:bg-indigo-600"
            >
              Contact for Schools
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function ServiceCard({
  title,
  subtitle,
  service,
  isLoading,
}: {
  title: string;
  subtitle: string;
  service?: ServiceCheckStatus;
  isLoading: boolean;
}) {
  const ok = service?.ok ?? false;
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            isLoading
              ? "bg-slate-800 text-slate-300"
              : ok
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isLoading ? "bg-slate-400" : ok ? "bg-emerald-400" : "bg-rose-400"
            }`}
          />
          {isLoading ? "Checking" : ok ? "Connected" : "Offline"}
        </span>
      </div>

      <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3 text-xs text-slate-300">
        <div className="flex justify-between">
          <span className="text-slate-400">Status</span>
          <span className="font-mono">{isLoading ? "Checking" : ok ? "Reachable" : "Unavailable"}</span>
        </div>
        {service?.latencyMs !== undefined && (
          <div className="flex justify-between">
            <span className="text-slate-400">Latency</span>
            <span className="font-mono">{service.latencyMs} ms</span>
          </div>
        )}
        {service?.details &&
          Object.entries(service.details).map(([key, value]) => (
            <div key={key} className="flex justify-between">
              <span className="text-slate-400">{key}</span>
              <span className="font-mono text-slate-200">{String(value)}</span>
            </div>
          ))}
        {service?.error && (
          <p className="mt-2 rounded bg-rose-950/60 p-2 font-mono text-rose-300">{service.error}</p>
        )}
      </div>
    </div>
  );
}

function SystemStatusPage() {
  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: healthKeys.status(),
    queryFn: fetchHealthStatus,
  });

  const handleRefresh = async () => {
    const result = await refetch();
    if (result.isError) {
      toast.error(result.error instanceof Error ? result.error.message : "Failed to reach API");
    } else if (result.data?.status === "ok") {
      toast.success("PostgreSQL & Valkey connected");
    } else {
      toast.error(`System status: ${result.data?.status ?? "unknown"}`);
    }
  };

  return (
    <main className="min-h-[calc(100vh-140px)] bg-slate-950 px-4 py-12 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              SmartScorers Infrastructure
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">System Connection Status</h1>
            <p className="mt-1 text-sm text-slate-400">
              API endpoint: <code className="font-mono text-slate-300">{env.VITE_API_URL}/health</code>
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isFetching}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isFetching ? "Checking..." : "Refresh Status"}
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-slate-300">
              Overall Status:{" "}
              <strong
                className={
                  data?.status === "ok"
                    ? "text-emerald-400"
                    : data?.status === "degraded"
                      ? "text-amber-400"
                      : "text-rose-400"
                }
              >
                {isLoading ? "CHECKING" : (data?.status ?? "UNREACHABLE").toUpperCase()}
              </strong>
            </span>
            <span className="font-mono text-xs text-slate-400">
              {data
                ? `${data.uptimeSec !== undefined ? `Uptime: ${data.uptimeSec}s · ` : ""}${new Date(data.timestamp).toLocaleTimeString()}`
                : ""}
            </span>
          </div>

          {isError && (
            <p className="mt-3 rounded bg-rose-950/60 p-2.5 font-mono text-xs text-rose-300">
              API Error: {error instanceof Error ? error.message : "Could not reach backend API"}
            </p>
          )}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <ServiceCard
            title="PostgreSQL"
            subtitle="Prisma 7 + @prisma/adapter-pg"
            service={data?.services.postgres}
            isLoading={isLoading}
          />
          <ServiceCard
            title="Valkey"
            subtitle="ioredis (128 MB LRU cache)"
            service={data?.services.valkey}
            isLoading={isLoading}
          />
        </div>
      </div>
    </main>
  );
}

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <HomeLandingPage /> },
      { path: "/status", element: <SystemStatusPage /> },
      {
        path: "/login",
        element: withRouteSuspense(
          <LazyGuestRoute>
            <LazyPortalChooserView />
          </LazyGuestRoute>,
        ),
      },
      {
        path: "/register",
        element: withRouteSuspense(
          <LazyGuestRoute>
            <LazyRegisterStudentView />
          </LazyGuestRoute>,
        ),
      },
      {
        path: "/admin/login",
        element: withRouteSuspense(
          <LazyGuestRoute>
            <LazyPortalLoginView
              config={{
                portalName: "SaaS Super Admin Login",
                badge: "Platform Admin",
                subtitle: "Sign in with your global SaaS administrator credentials.",
                expectedUserTypes: ["SAAS_ADMIN"],
                accentClass: "bg-indigo-50 text-indigo-700",
              }}
            />
          </LazyGuestRoute>,
        ),
      },
      {
        path: "/institute/login",
        element: withRouteSuspense(
          <LazyGuestRoute>
            <LazyPortalLoginView
              config={{
                portalName: "Institute Owner Login",
                badge: "Institute Portal",
                subtitle: "Sign in to manage branches, roles, faculty, and institute settings.",
                expectedUserTypes: ["INSTITUTE"],
                accentClass: "bg-amber-50 text-amber-700",
                allowBranchInput: true,
              }}
            />
          </LazyGuestRoute>,
        ),
      },
      {
        path: "/faculty/login",
        element: withRouteSuspense(
          <LazyGuestRoute>
            <LazyPortalLoginView
              config={{
                portalName: "Faculty Login",
                badge: "Faculty Portal",
                subtitle: "Sign in to your assigned institute branch(es).",
                expectedUserTypes: ["FACULTY"],
                accentClass: "bg-sky-50 text-sky-700",
                allowBranchInput: true,
              }}
            />
          </LazyGuestRoute>,
        ),
      },
      {
        path: "/student/login",
        element: withRouteSuspense(
          <LazyGuestRoute>
            <LazyPortalLoginView
              config={{
                portalName: "Student Login",
                badge: "Student Portal",
                subtitle: "Sign in as an institute student or public learner.",
                expectedUserTypes: ["STUDENT"],
                accentClass: "bg-emerald-50 text-emerald-700",
                showRegisterLink: true,
              }}
            />
          </LazyGuestRoute>,
        ),
      },
      {
        path: "/dashboard",
        element: withRouteSuspense(
          <LazyProtectedRoute>
            <LazyRolePermissionsDashboard />
          </LazyProtectedRoute>,
        ),
      },
    ],
  },
]);
