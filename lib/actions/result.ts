import { ZodError } from "zod";
import { DomainError } from "@/lib/db/errors";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string };

export function toActionError(err: unknown): { ok: false; error: string } {
  if (err instanceof DomainError) {
    return { ok: false, error: err.message };
  }
  if (err instanceof ZodError) {
    return { ok: false, error: err.issues[0]?.message ?? "Invalid input." };
  }
  return { ok: false, error: "Something went wrong. Please try again." };
}
