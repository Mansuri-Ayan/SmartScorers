import { useMemo, useState } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useCurrentUserQuery, useLogoutMutation } from "../hooks/useAuth";

export function RolePermissionsDashboard() {
  const storeUser = useAuthStore((s) => s.user);
  const meQuery = useCurrentUserQuery(true);
  const logoutMutation = useLogoutMutation();
  const [search, setSearch] = useState("");

  const profile = meQuery.data ?? storeUser;

  const groupedPermissions = useMemo(() => {
    const list = profile?.permissions ?? [];
    const term = search.trim().toLowerCase();
    const filtered = term ? list.filter((p) => p.toLowerCase().includes(term)) : list;

    const groups = new Map<string, string[]>();
    for (const key of filtered) {
      const [mod = "general"] = key.split(":");
      const current = groups.get(mod) ?? [];
      current.push(key);
      groups.set(mod, current);
    }
    return Array.from(groups.entries());
  }, [profile?.permissions, search]);

  if (!profile) {
    return null;
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Authenticated Session · {profile.userType}
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {profile.firstName} {profile.lastName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{profile.email}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void meQuery.refetch()}
            disabled={meQuery.isFetching}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {meQuery.isFetching ? "Refreshing..." : "Refresh /me"}
          </button>
          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {logoutMutation.isPending ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">User Type</p>
          <p className="mt-1 text-base font-bold text-slate-950">{profile.userType}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Platform Admin</p>
          <p className="mt-1 text-base font-bold text-slate-950">
            {profile.isPlatformAdmin ? "Yes (Global)" : "No"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Institute Scope</p>
          <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-800">
            {profile.instituteId ?? "None (Global / Public)"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Active Branch</p>
          <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-800">
            {profile.branchId ?? "None"}
          </p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
          Assigned Roles ({profile.roleCodes.length})
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.roleCodes.map((code) => (
            <span
              key={code}
              className="rounded-lg bg-slate-950 px-3 py-1.5 font-mono text-xs font-semibold text-white"
            >
              {code}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
            Effective Permissions ({profile.permissions.length})
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter permissions (e.g. roles:, tests:)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs outline-none focus:border-indigo-500 sm:w-64"
          />
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {groupedPermissions.map(([moduleName, keys]) => (
            <div key={moduleName} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide text-slate-800 uppercase">
                  {moduleName}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                  {keys.length}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {keys.map((key) => (
                  <span
                    key={key}
                    className="rounded-md bg-white px-2 py-1 font-mono text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200/70"
                  >
                    {key}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
