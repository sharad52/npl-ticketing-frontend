import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { TokenPair } from "../types/booking";
import { AUTH_EXPIRED_EVENT, tokenStore } from "./tokenStore";

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8001/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

/** Endpoints where a 401 means "wrong credentials", never "refresh and retry". */
const NO_REFRESH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh"];

// Single-flight: concurrent 401s share one refresh request.
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) throw new Error("No refresh token available");
  // Bare axios: must not go through the interceptors below.
  const { data } = await axios.post<TokenPair>(`${API_BASE_URL}/auth/refresh`, {
    refresh_token: refreshToken,
  });
  tokenStore.save(data);
  return data.access_token;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const path = original?.url ?? "";
    const canRefresh =
      error.response?.status === 401 &&
      original !== undefined &&
      !original._retry &&
      !NO_REFRESH_PATHS.some((p) => path.endsWith(p));

    if (!canRefresh) return Promise.reject(error);

    original._retry = true;
    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newAccessToken = await refreshPromise;
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(original);
    } catch {
      tokenStore.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      return Promise.reject(error);
    }
  },
);
