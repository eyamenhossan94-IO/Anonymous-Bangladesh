import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, clearRateLimitBuckets } from "@/lib/security/rate-limit";
import {
  generateReportReferenceCode,
  generateSecureToken,
  hashIpAddress,
  sha256Hex
} from "@/lib/security/crypto";

describe("Security Rate Limiter", () => {
  beforeEach(() => {
    clearRateLimitBuckets();
    vi.useRealTimers();
  });

  it("enforces request limits and resets after window expiration", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));

    const first = checkRateLimit("login:1.2.3.4", 2, 10_000);
    const second = checkRateLimit("login:1.2.3.4", 2, 10_000);
    const blocked = checkRateLimit("login:1.2.3.4", 2, 10_000);

    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(second).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(10);

    vi.advanceTimersByTime(10_001);
    const reset = checkRateLimit("login:1.2.3.4", 2, 10_000);
    expect(reset).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
  });

  it("denies non-positive limits safely", () => {
    expect(checkRateLimit("bad", 0, 5000).allowed).toBe(false);
    expect(checkRateLimit("bad", 5, 0).allowed).toBe(false);
  });
});

describe("Security Crypto Helpers", () => {
  it("generates unique tokens, deterministic SHA-256 hashes, and report codes", () => {
    const tokenA = generateSecureToken(16);
    const tokenB = generateSecureToken(16);
    expect(tokenA).toHaveLength(32);
    expect(tokenA).not.toBe(tokenB);

    expect(sha256Hex("bangladesh")).toBe(sha256Hex("bangladesh"));
    expect(sha256Hex("bangladesh")).toHaveLength(64);

    const hashedIp = hashIpAddress("203.0.113.10");
    expect(hashedIp).toHaveLength(32);
    expect(hashedIp).not.toContain("203.0.113.10");

    expect(generateReportReferenceCode()).toMatch(/^AB-RPT-\d{4}-[0-9A-F]{6}$/);
  });
});
