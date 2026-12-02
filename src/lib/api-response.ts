import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return fail(firstIssue?.message || "Validation failed", 400, err.issues);
  }
  console.error("API Error:", err);
  return fail("Internal server error", 500);
}
