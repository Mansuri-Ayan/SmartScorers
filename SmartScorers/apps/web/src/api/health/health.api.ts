import type { ApiSuccessResponse, HealthStatusPayload } from "@smartscorers/shared";
import { apiClient } from "@/api/axiosInstance";

export async function fetchHealthStatus(): Promise<HealthStatusPayload> {
  const response = await apiClient.get<ApiSuccessResponse<HealthStatusPayload>>("/health", {
    validateStatus: (status) => status === 200 || status === 503,
  });
  return response.data.data;
}
