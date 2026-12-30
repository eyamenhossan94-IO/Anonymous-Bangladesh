# Security & Privacy Notes

Anonymous Bangladesh separates account security records from public community activity, while being upfront with users about what software alone cannot promise.

## Protections Implemented

1. **Password Storage**: Passwords are hashed with Argon2id (`t=3`, `m=65536`, `p=1`, 16-byte random salt) via `@noble/hashes/argon2`. Plaintext passwords are never logged or returned.
2. **Session Cookies & CSRF**: Sessions are stored as SHA-256 hashes in `user_sessions` and delivered in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production). State-changing routes check `Origin` / `Host` consistency.
3. **Brute-Force & Velocity Controls**: Failed logins increment `failedLoginAttempts` and trigger a 15-minute lockout at 5 consecutive failures. Sliding-window rate limiters guard registration, login, place creation, review posting, helpful votes, and messaging.
4. **Input Sanitization & Parameterized Queries**: All API inputs pass Zod schema validation and control-character/angle-bracket escaping (`sanitizeText`). Database queries run through Prisma parameterized statements.
5. **EXIF & GPS Stripping**: Before any uploaded JPEG or PNG image is stored, `src/lib/media/exif-strip.ts` strips `APP1`/`APP2`/`APP13`/`COM` and PNG `eXIf`/`tEXt` chunks so camera models and GPS coordinates cannot leak.
6. **Role-Based Access Isolation**:
   - `PLACE_REVIEWER`, `CONTENT_MODERATOR`, and `SAFETY_MODERATOR` only see queues relevant to their duties.
   - `SensitiveReport` records (`Report & Expose`) are restricted strictly to `SENSITIVE_REPORT_HANDLER` and `SUPER_ADMIN`, and every view or status update writes to `report_access_logs`.
   - Business owners cannot delete negative reviews or pay for better placement.

## Privacy Limitations (Important)

No internet-connected web application can guarantee absolute anonymity against network-level observers, browser fingerprinting outside our control, or lawful legal process. Members are advised never to share real names, phone numbers, workplace IDs, or unredacted personal documents in public threads or uploads.

## Security Regression Checks

The Vitest suite verifies password hashing, rate limiting, crypto helpers, public-profile privacy, role permissions, text/URL sanitization, geo/coordinate bounds, duplicate matching, trust/safety aggregation, translation parity, and image metadata stripping. Run it whenever authentication, moderation, upload, or place-validation code changes:

```bash
npm test
```
