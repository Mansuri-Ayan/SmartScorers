import { Link } from "react-router";

const PORTALS = [
  {
    to: "/student/login",
    badge: "Student Portal",
    title: "Student Login",
    description: "Institute-enrolled students and independent public learners.",
    badgeClass: "bg-emerald-50 text-emerald-700",
  },
  {
    to: "/faculty/login",
    badge: "Faculty Portal",
    title: "Faculty Login",
    description: "Teachers assigned to one or more institute branches.",
    badgeClass: "bg-sky-50 text-sky-700",
  },
  {
    to: "/institute/login",
    badge: "Institute Portal",
    title: "Institute Owner Login",
    description: "Manage branches, custom roles, faculty, and institute operations.",
    badgeClass: "bg-amber-50 text-amber-700",
  },
  {
    to: "/admin/login",
    badge: "Platform Admin",
    title: "SaaS Super Admin",
    description: "Global platform operator managing institutes and entitlements.",
    badgeClass: "bg-indigo-50 text-indigo-700",
  },
] as const;

export function PortalChooserView() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Role-Separated Sign In
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
          Choose Your Portal
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Select the login page matching your account type to inspect your active roles and permissions.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {PORTALS.map((portal) => (
          <Link
            key={portal.to}
            to={portal.to}
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-400 hover:shadow-md"
          >
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${portal.badgeClass}`}
            >
              {portal.badge}
            </span>
            <h2 className="mt-3 text-lg font-bold text-slate-950 group-hover:text-indigo-600">
              {portal.title} →
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{portal.description}</p>
          </Link>
        ))}
      </div>

      <p className="mt-6 text-center text-xs text-slate-500">
        Joining outside an institute?{" "}
        <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
          Register as a Public Student
        </Link>
      </p>
    </main>
  );
}
