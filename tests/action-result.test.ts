import { describe, expect, it } from "vitest";
import { z } from "zod";
import { toActionError } from "@/lib/actions/result";
import { ForbiddenError, RateLimitError, ValidationError } from "@/lib/db/errors";

describe("Server Action error boundary", () => {
  it("test_toActionError_domainError_returnsDomainMessage", () => {
    expect(toActionError(new ValidationError("Caption is too short."))).toEqual({
      ok: false,
      error: "Caption is too short.",
    });
    expect(toActionError(new ForbiddenError("Steward role is required."))).toEqual({
      ok: false,
      error: "Steward role is required.",
    });
    expect(toActionError(new RateLimitError())).toEqual({
      ok: false,
      error: "Daily limit reached. Please try again tomorrow.",
    });
  });

  it("test_toActionError_zodError_returnsFirstValidationIssue", () => {
    const schema = z.object({
      title: z.string().min(3, "Title must be at least 3 characters."),
    });
    const parsed = schema.safeParse({ title: "Hi" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(toActionError(parsed.error)).toEqual({
        ok: false,
        error: "Title must be at least 3 characters.",
      });
    }
  });

  it("test_toActionError_unexpectedError_returnsGenericMessageWithoutLeakingDetails", () => {
    const result = toActionError(new Error("ECONNREFUSED postgres://secret-host:5432"));
    expect(result).toEqual({
      ok: false,
      error: "Something went wrong. Please try again.",
    });
    expect(result.error).not.toContain("secret-host");
  });
});
