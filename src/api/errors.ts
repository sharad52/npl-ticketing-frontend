import { AxiosError } from "axios";

interface ValidationIssue {
  loc?: unknown;
  msg?: unknown;
}

function describeValidation(detail: ValidationIssue[]): string {
  return detail
    .map((item) => {
      const loc = Array.isArray(item.loc) ? item.loc.filter((p) => p !== "body").join(".") : "";
      const msg = typeof item.msg === "string" ? item.msg : "is invalid";
      return loc ? `${loc}: ${msg}` : msg;
    })
    .join("; ");
}

/**
 * Turn any thrown value into one sentence a fan can act on. Server `detail`
 * strings are written for people, so they win; otherwise map by status.
 */
export function friendlyError(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    if (!err.response) {
      return err.code === "ECONNABORTED"
        ? "The server took too long to answer. Try again."
        : "Can't reach the ticketing server. Check your connection and try again.";
    }
    const detail: unknown = err.response.data?.detail;
    if (typeof detail === "string" && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length > 0) return describeValidation(detail);

    switch (err.response.status) {
      case 401:
        return "Your session ended. Sign in again.";
      case 404:
        return "That wasn't found. It may have been removed.";
      case 409:
        return "Someone got there first. Pick another seat.";
      case 429:
        return "Too many attempts. Wait a moment and try again.";
      default:
        if (err.response.status >= 500) return "The server hit a problem. Try again in a moment.";
    }
    return fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function statusOf(err: unknown): number | undefined {
  return err instanceof AxiosError ? err.response?.status : undefined;
}
