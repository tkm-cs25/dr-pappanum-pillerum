import { afterEach, describe, expect, it } from "vitest";
import { isHttpUrl, isVercelBlobUrl } from "@/lib/validation/url";
import { validateBlobUploadRequest } from "@/lib/services/memories";
import { ValidationError } from "@/lib/db/errors";

describe("URL & Vercel Blob upload validation (pure security invariants)", () => {
  const originalHost = process.env.VERCEL_BLOB_STORE_HOST;

  afterEach(() => {
    if (originalHost !== undefined) {
      process.env.VERCEL_BLOB_STORE_HOST = originalHost;
    } else {
      delete process.env.VERCEL_BLOB_STORE_HOST;
    }
  });

  it("test_isHttpUrl_rejectsJavascriptAndDataSchemes", () => {
    expect(isHttpUrl("https://github.com/tkmce")).toBe(true);
    expect(isHttpUrl("http://localhost:3000")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });

  it("test_isVercelBlobUrl_pinnedStoreHost_rejectsForeignStoresAndExtraUrlParts", () => {
    process.env.VERCEL_BLOB_STORE_HOST = "yjlx7bovrv86mab8.public.blob.vercel-storage.com";

    expect(
      isVercelBlobUrl("https://yjlx7bovrv86mab8.public.blob.vercel-storage.com/memories/pic.jpg")
    ).toBe(true);
    expect(
      isVercelBlobUrl("https://attacker-store.public.blob.vercel-storage.com/memories/pic.jpg")
    ).toBe(false);
    expect(
      isVercelBlobUrl("https://yjlx7bovrv86mab8.public.blob.vercel-storage.com/memories/pic.jpg?download=1")
    ).toBe(false);
    expect(
      isVercelBlobUrl("https://user:pass@yjlx7bovrv86mab8.public.blob.vercel-storage.com/memories/pic.jpg")
    ).toBe(false);
  });

  it("test_validateBlobUploadRequest_blocksPathTraversalAndInvalidInputs", () => {
    expect(() =>
      validateBlobUploadRequest({ pathname: "memories/../secrets/file.jpg" })
    ).toThrow(ValidationError);
    expect(() =>
      validateBlobUploadRequest({ pathname: "memories\\file.jpg" })
    ).toThrow(ValidationError);
    expect(() =>
      validateBlobUploadRequest({ pathname: "avatars/portrait.png", contentType: "image/png", sizeBytes: 1024 })
    ).not.toThrow();
  });
});
