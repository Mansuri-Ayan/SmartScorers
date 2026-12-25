import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useAuthStore } from "@/store/auth.store";

export function GuestRoute({ children }: { children: ReactNode }) {
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);

  if (isInitialized && accessToken && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
