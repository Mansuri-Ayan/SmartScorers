import { loginSchema, type UserTypeValue } from "@smartscorers/shared";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router";
import { logoutUser } from "@/api/auth/auth.api";
import { useAuthStore } from "@/store/auth.store";
import { useLoginMutation } from "../hooks/useAuth";

export interface PortalConfig {
  portalName: string;
  badge: string;
  subtitle: string;
  expectedUserTypes: readonly UserTypeValue[];
  accentClass: string;
  allowBranchInput?: boolean;
  showRegisterLink?: boolean;
}

const PORTAL_ROUTE_BY_USER_TYPE: Record<UserTypeValue, string> = {
  SAAS_ADMIN: "/admin/login",
  INSTITUTE: "/institute/login",
  FACULTY: "/faculty/login",
  STUDENT: "/student/login",
};

export function PortalLoginView({ config }: { config: PortalConfig }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [branchId, setBranchId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [portalError, setPortalError] = useState<string | null>(null);

  const navigate = useNavigate();
  const loginMutation = useLoginMutation();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    setPortalError(null);

    const parsed = loginSchema.safeParse({
      email,
      password,
      ...(config.allowBranchInput && branchId.trim() ? { branchId: branchId.trim() } : {}),
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      const flat = parsed.error.flatten().fieldErrors;
      for (const [k, v] of Object.entries(flat)) {
        if (v?.[0]) nextErrors[k] = v[0];
      }
      setFieldErrors(nextErrors);
      return;
    }

    try {
      const session = await loginMutation.mutateAsync(parsed.data);
      if (!config.expectedUserTypes.includes(session.user.userType)) {
        await logoutUser().catch(() => undefined);
        clearAuth();
        const correctPath = PORTAL_ROUTE_BY_USER_TYPE[session.user.userType];
        const msg = `This account is ${session.user.userType}. Please sign in at ${correctPath}.`;
        setPortalError(msg);
        toast.error(msg);
        return;
      }

      toast.success(`Signed in as ${session.user.firstName}`);
      void navigate("/dashboard", { replace: true });
    } catch {
      // Handled via mutation onError toast.
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${config.accentClass}`}
        >
          {config.badge}
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950">
          {config.portalName}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{config.subtitle}</p>

        {portalError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {portalError}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
            )}
          </div>

          {config.allowBranchInput && (
            <div>
              <label htmlFor="branchId" className="block text-xs font-semibold text-slate-700">
                Branch ID (Optional)
              </label>
              <input
                id="branchId"
                type="text"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                placeholder="UUID of branch (defaults to primary)"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.branchId && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.branchId}</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loginMutation.isPending ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Switch login portal
          </Link>
          {config.showRegisterLink && (
            <Link to="/register" className="font-medium text-slate-700 hover:text-indigo-600">
              New outside student? Register →
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
