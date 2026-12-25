export interface ApiErrorResponse {
  success: false;
  message: string;
  code?: string;
  details?: Record<string, string[] | undefined>;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

export interface ServiceCheckStatus {
  ok: boolean;
  latencyMs?: number;
  details?: Record<string, unknown>;
  error?: string;
}

export interface HealthStatusPayload {
  status: "ok" | "degraded" | "down";
  uptimeSec?: number;
  timestamp: string;
  services: {
    postgres: ServiceCheckStatus;
    valkey: ServiceCheckStatus;
  };
}
