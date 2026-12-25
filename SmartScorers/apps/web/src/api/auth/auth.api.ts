import type {
  ApiSuccessResponse,
  AuthSessionPayload,
  AuthUserProfile,
  LoginBody,
  RegisterBody,
} from "@smartscorers/shared";
import { apiClient } from "@/api/axiosInstance";

export async function loginUser(body: LoginBody): Promise<AuthSessionPayload> {
  const res = await apiClient.post<ApiSuccessResponse<AuthSessionPayload>>("/auth/login", body);
  return res.data.data;
}

export async function registerStudent(body: RegisterBody): Promise<AuthSessionPayload> {
  const res = await apiClient.post<ApiSuccessResponse<AuthSessionPayload>>("/auth/register", body);
  return res.data.data;
}

export async function refreshSession(): Promise<AuthSessionPayload> {
  const res = await apiClient.post<ApiSuccessResponse<AuthSessionPayload>>("/auth/refresh");
  return res.data.data;
}

export async function logoutUser(): Promise<void> {
  await apiClient.post("/auth/logout");
}

export async function fetchCurrentUser(): Promise<AuthUserProfile> {
  const res = await apiClient.get<ApiSuccessResponse<AuthUserProfile>>("/auth/me");
  return res.data.data;
}
