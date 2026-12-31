import { ApiError, toApiError } from "@/lib/api/errors";

describe("API error normalisation", () => {
  it("maps network failures to offline", () => expect(toApiError(new TypeError("Network request failed")).code).toBe("offline"));
  it("maps Postgres RLS / constraint / rate-limit codes", () => {
    expect(toApiError({ code: "42501", message: "x" }).code).toBe("forbidden");
    expect(toApiError({ code: "23514", message: 'new row violates check constraint "contacts_phone_check"' }).message).toMatch(/international/);
    expect(toApiError({ code: "P0429", message: "Too many support requests." }).code).toBe("rate_limited");
  });
  it("marks only transient errors retryable", () => {
    expect(new ApiError("server", "x").retryable).toBe(true);
    expect(new ApiError("validation", "x").retryable).toBe(false);
    expect(new ApiError("quota_exceeded", "x").retryable).toBe(false);
  });
});
