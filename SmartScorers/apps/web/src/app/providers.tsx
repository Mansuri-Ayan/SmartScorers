import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Toaster } from "react-hot-toast";
import { ErrorBoundary } from "@/app/ErrorBoundary";
import { useAuthBootstrap } from "@/features/auth/hooks/useAuth";
import { queryClient } from "@/lib/queryClient";

function AuthBootstrapGate({ children }: { children: ReactNode }) {
  useAuthBootstrap();
  return <>{children}</>;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthBootstrapGate>{children}</AuthBootstrapGate>
        <Toaster position="top-right" />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
