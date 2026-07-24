/**
 * Server-side environment access. Every value is read lazily so that importing
 * a module never crashes the build when an unrelated variable is missing.
 */

function required(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function jwtSecret(): Uint8Array {
  const secret = required("JWT_SECRET");

  if (secret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }

  return new TextEncoder().encode(secret);
}

/** Session lifetime in seconds. Defaults to 8 hours. */
export function sessionMaxAge(): number {
  const raw = process.env.SESSION_MAX_AGE_SECONDS;
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 60 * 60 * 8;
}

export const isProduction = process.env.NODE_ENV === "production";
