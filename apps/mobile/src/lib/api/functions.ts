import { supabase } from "../supabase";
import { env } from "../env";
import { ApiError, type ApiErrorCode, isNetworkError } from "./errors";

/** Calls an Edge Function with the user's JWT, a timeout and optional cancellation. */
export async function callFunction<T>(name: string, body: unknown, opts: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError("unauthorized", "Please sign in again.");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error("timeout")), opts.timeoutMs ?? 60_000);
  opts.signal?.addEventListener("abort", () => ctrl.abort(opts.signal?.reason));
  let res: Response;
  try {
    res = await fetch(`${env.supabaseUrl}/functions/v1/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, apikey: env.supabaseAnonKey },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    if (opts.signal?.aborted) throw new ApiError("unknown", "Cancelled");
    if (ctrl.signal.aborted) throw new ApiError("ai_timeout", "The request took too long. Please try again.");
    if (isNetworkError(e)) throw new ApiError("offline", "You're offline. Connect to the internet to use this.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (json?.error?.code as string) ?? "";
    const mapped: ApiErrorCode =
      res.status === 401 ? "unauthorized" :
      ["quota_exceeded", "rate_limited", "ai_not_configured", "ai_timeout", "ai_invalid_response", "ai_refused", "ai_busy"].includes(code)
        ? (code as ApiErrorCode) :
      res.status === 400 ? "validation" : res.status === 404 ? "not_found" : res.status >= 500 ? "server" : "unknown";
    throw new ApiError(mapped, json?.error?.message ?? `Request failed (${res.status})`, res.status);
  }
  return json as T;
}
