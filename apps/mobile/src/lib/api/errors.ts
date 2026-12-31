// Normalises Supabase / PostgREST / Edge Function / network errors into one shape the UI can render.
export type ApiErrorCode =
  | "offline" | "unauthorized" | "forbidden" | "not_found" | "validation" | "conflict" | "rate_limited"
  | "quota_exceeded" | "ai_not_configured" | "ai_timeout" | "ai_invalid_response" | "ai_refused" | "ai_busy"
  | "server" | "unknown";

export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message: string, public status?: number) {
    super(message);
    this.name = "ApiError";
  }
  get retryable() {
    return ["offline", "server", "ai_timeout", "ai_busy", "rate_limited", "unknown"].includes(this.code);
  }
}

const PG_CODES: Record<string, ApiErrorCode> = {
  "42501": "forbidden", "23505": "conflict", "23514": "validation", "22023": "validation", "22008": "validation",
  "P0002": "not_found", "P0429": "rate_limited", "PGRST116": "not_found", "PGRST301": "unauthorized",
};

const FRIENDLY: Partial<Record<ApiErrorCode, string>> = {
  offline: "Couldn't reach the server. Check your connection and try again.",
  unauthorized: "Your session has expired. Please sign in again.",
  forbidden: "You don't have permission to do that.",
  not_found: "We couldn't find that item.",
  conflict: "This already exists.",
  server: "Something went wrong on our side. Please try again.",
};

export function isNetworkError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  return /Network request failed|Failed to fetch|fetch failed|request has been cancel+ed|network|ECONNREFUSED|timed? ?out|AbortError/i.test(msg);
}

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (isNetworkError(e)) return new ApiError("offline", FRIENDLY.offline!);
  const anyE = e as { code?: string; message?: string; status?: number; details?: string };
  if (anyE?.code && PG_CODES[anyE.code]) {
    const code = PG_CODES[anyE.code];
    const msg = code === "validation" || code === "rate_limited" ? cleanPgMessage(anyE.message) : FRIENDLY[code];
    return new ApiError(code, msg ?? anyE.message ?? "Request failed", anyE.status);
  }
  if (anyE?.status === 401) return new ApiError("unauthorized", FRIENDLY.unauthorized!, 401);
  if (anyE?.status && anyE.status >= 500) return new ApiError("server", FRIENDLY.server!, anyE.status);
  return new ApiError("unknown", anyE?.message || "Something went wrong.");
}

function cleanPgMessage(m?: string): string {
  if (!m) return "Please check the details and try again.";
  if (/violates check constraint "contacts_email_check"/.test(m)) return "That email address isn't valid.";
  if (/violates check constraint "contacts_phone_check"/.test(m)) return "Phone must be in international format (+...).";
  if (/date\/time field value out of range|birthday_valid/.test(m)) return "That birthday date doesn't exist.";
  if (/violates check constraint/.test(m)) return "Some details are invalid. Please review the form.";
  return m;
}

/** Throws ApiError when a supabase-js result carries an error. */
/** Throws an offline ApiError up front when the device is known to be offline. */
export function assertOnline(isOnline: boolean) {
  if (!isOnline) throw new ApiError("offline", FRIENDLY.offline!);
}

export function unwrap<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data;
}
