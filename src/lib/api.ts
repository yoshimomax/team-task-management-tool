import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "./auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof AuthError) return jsonError("Unauthorized", 401);
  if (err instanceof ZodError) {
    return jsonError(err.issues.map((i) => i.message).join(", "), 400);
  }
  console.error(err);
  return jsonError("Internal server error", 500);
}
