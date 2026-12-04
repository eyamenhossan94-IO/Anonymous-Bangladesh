import { createHash, randomBytes } from "crypto";

export function generateSecureToken(byteLength = 32): string {
  return randomBytes(byteLength).toString("hex");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Hashes an IP address with a server secret so abuse checks work without storing raw client IPs.
 */
export function hashIpAddress(ip: string): string {
  const secret = process.env.SESSION_SECRET || "local-dev-ip-salt";
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Generates a private tracking reference for Report & Expose submissions.
 * Example: AB-RPT-2026-9F3K2M
 */
export function generateReportReferenceCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
  return `AB-RPT-${year}-${suffix}`;
}
