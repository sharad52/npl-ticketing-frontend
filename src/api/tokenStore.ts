import type { TokenPair } from "../types/booking";

const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

/** Fired when the session can no longer be refreshed; AuthContext signs the user out. */
export const AUTH_EXPIRED_EVENT = "npl:auth-expired";

export const tokenStore = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  save(tokens: TokenPair): void {
    localStorage.setItem(ACCESS_KEY, tokens.access_token);
    localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
  },
  clear(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};
