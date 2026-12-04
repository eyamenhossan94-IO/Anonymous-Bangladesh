import { argon2id } from "@noble/hashes/argon2";
import { randomBytes, timingSafeEqual } from "crypto";

const ARGON2_OPTS = {
  t: 3, // iterations
  m: 65536, // 64 MiB memory cost
  p: 1, // parallelism
  dkLen: 32
};

/**
 * Hashes a user password using Argon2id with a 16-byte random salt.
 * Stored format: $argon2id$v=19$m=65536,t=3,p=1$<base64_salt>$<base64_hash>
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = argon2id(new TextEncoder().encode(password), salt, ARGON2_OPTS);
  return `$argon2id$v=19$m=${ARGON2_OPTS.m},t=${ARGON2_OPTS.t},p=${ARGON2_OPTS.p}$${Buffer.from(salt).toString("base64")}$${Buffer.from(hash).toString("base64")}`;
}

/**
 * Verifies a plaintext password against a stored Argon2id hash in constant time.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 6 || parts[1] !== "argon2id") {
      return false;
    }

    const paramPart = parts[3];
    const params = Object.fromEntries(
      paramPart.split(",").map((kv) => {
        const [k, v] = kv.split("=");
        return [k, Number(v)];
      })
    );

    const salt = Buffer.from(parts[4], "base64");
    const expectedHash = Buffer.from(parts[5], "base64");

    const derived = argon2id(new TextEncoder().encode(password), salt, {
      t: params.t || ARGON2_OPTS.t,
      m: params.m || ARGON2_OPTS.m,
      p: params.p || ARGON2_OPTS.p,
      dkLen: expectedHash.length
    });

    return timingSafeEqual(Buffer.from(derived), expectedHash);
  } catch {
    return false;
  }
}
