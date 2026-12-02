import { z } from "zod";

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isVercelBlobUrl(value: string): boolean {
  const expectedHost = process.env.VERCEL_BLOB_STORE_HOST?.trim().toLowerCase();
  try {
    const parsed = new URL(value);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      parsed.search ||
      parsed.hash
    ) {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return expectedHost
      ? host === expectedHost
      : host.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export function optionalHttpUrlSchema(message = "Must be a valid http(s) URL.") {
  return z
    .string()
    .trim()
    .refine((val) => val === "" || isHttpUrl(val), { message })
    .optional();
}

export const vercelBlobUrlSchema = z
  .string()
  .trim()
  .refine((val) => isVercelBlobUrl(val), {
    message: "Photo URL must be an HTTPS Vercel Blob URL.",
  });
