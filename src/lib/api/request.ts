import type { NextRequest } from "next/server";

/** Best-effort client IP, used for audit logs and rate limiting. */
export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}
