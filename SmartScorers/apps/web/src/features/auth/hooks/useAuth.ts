import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiErrorResponse } from "@smartscorers/shared";
import { AxiosError } from "axios";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  refreshSession,
  registerStudent,
} from "@/api/auth/auth.api";
import { authKeys } from "@/api/auth/auth.keys";
import type { LoginBody, RegisterBody } from "@/api/auth/auth.types";
import { useAuthStore } from "@/store/auth.store";

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as Partial<ApiErrorResponse> | undefined;
    if (data?.message) {
      return data.message;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

/** Silently restore an active httpOnly refresh session once on initial mount. */
export function useAuthBootstrap(): void {
  const isInitialized = useAuthStore((s) => s.isInitialized);

  useEffect(() => {
    if (isInitialized) {
      return;
    }

    let cancelled = false;
    void refreshSession()
      .then((session) => {
        if (!cancelled) {
          useAuthStore.getState().setSession(session);
        }
      })
      .catch(() => {
        if (!cancelled) {
          useAuthStore.getState().clearAuth();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isInitialized]);
}

export function useCurrentUserQuery(enabled = true) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);

  const query = useQuery({
    queryKey: authKeys.me(),
    queryFn: fetchCurrentUser,
    enabled: enabled && Boolean(accessToken),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (query.data) {
      setUser(query.data);
    }
  }, [query.data, setUser]);

  return query;
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (body: LoginBody) => loginUser(body),
    onSuccess: (session) => {
      setSession(session);
      queryClient.setQueryData(authKeys.me(), session.user);
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err, "Login failed"));
    },
  });
}

export function useRegisterMutation() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (body: RegisterBody) => registerStudent(body),
    onSuccess: (session) => {
      setSession(session);
      queryClient.setQueryData(authKeys.me(), session.user);
      toast.success("Account created");
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err, "Registration failed"));
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => logoutUser(),
    onSettled: () => {
      clearAuth();
      queryClient.removeQueries({ queryKey: authKeys.all });
      toast.success("Signed out");
      void navigate("/login", { replace: true });
    },
  });
}
