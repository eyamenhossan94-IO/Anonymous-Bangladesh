# REST API Reference

All state-changing endpoints (`POST`, `PATCH`, `DELETE`) verify same-origin headers (`verifySameOrigin`) and validate request bodies with Zod (`src/lib/validation/schemas.ts`).

## Auth & Profiles

- `POST /api/auth/register` — Creates a private `User` (Argon2id hash) + public `AnonymousProfile`, issues an email verification token, and opens an HTTP-only session cookie.
- `GET|POST /api/auth/verify-email` — Consumes verification token, activates account, and awards `+20` BRS points.
- `POST /api/auth/login` — Checks credentials, locks temporarily after 5 failed attempts, and sets session cookie.
- `POST /api/auth/logout` — Revokes the active `UserSession` row and clears the cookie.
- `GET /api/auth/me` — Returns current authenticated public profile, role permissions, BRS progress, and unread notification count.
- `GET|PATCH|DELETE /api/profiles/me` — Reads personal stats/ledger (or downloads JSON export with `?export=1`), updates public handle (14-day cooldown) and privacy toggles, or flags account for deletion.
- `GET /api/profiles/[username]` — Public anonymous member card, earned badges, and recent contributions.

## Discover Bangladesh, Reviews & Safety

- `GET|POST /api/places` — Lists approved places with division, district, category, safety label, budget, mood, hidden-gem, and distance sorting; submits new places (`PENDING`) after running a 250m duplicate check.
- `GET /api/places/[slug]` — Returns place details, Trust-Ranked reviews (`recommended | helpful | newest | highest | lowest`), and time-of-day `PlaceSafetySummary`.
- `POST /api/place-reviews` — Publishes a unique review per user/place, computes initial `rankingScore` + explanation, optionally confirms a visit, and updates `Place.averageRating`.
- `POST /api/place-reviews/vote` — Records a helpful vote (blocks self-voting and caps velocity), awards `+3` BRS points to the author, and recalculates review ranking.
- `POST /api/visit-confirmations` — Marks a genuine visit (`+10` BRS points) and updates district journey progress.
- `GET|POST /api/safety` — Filters Safe Bangladesh listings by personal safety tags or time of day; submits new `SafetyReview` entries (`+15` BRS points) and recalculates the place's label.
- `POST /api/safety-reports` — Logs a private safety concern for Safety Moderator review.
- `POST /api/upload` — Accepts JPEG/PNG/WebP images up to 5 MB, checks file headers, strips EXIF/GPS metadata, and returns the sanitized image URL.

## Social, Collections, Reporting & Admin

- `GET|POST /api/posts` and `POST /api/posts/[id]/interact` — Community feed, Confession Zone, expiring Whisper posts, polls, likes, bookmarks, and nested replies.
- `GET|POST /api/communities` — Lists interest/location groups and toggles membership.
- `GET|POST /api/polls` — Fetches Bangladesh Pulse polls and records single votes per member.
- `GET|POST /api/collections` — Manages saved places, custom collections, visited districts (out of 64), and multi-stop trip itineraries.
- `GET|PATCH /api/notifications` — Fetches and marks notifications as read.
- `GET|POST /api/messages` — Private & anonymous inbox threads, request acceptance, and user blocking.
- `GET|POST /api/reports` — Ordinary content flags (`POST`, `PLACE`, `PLACE_REVIEW`) and private `Report & Expose` cases (`kind: "sensitive"`) with `AB-RPT-...` tracking numbers.
- `GET /api/search?q=...` — Searches across places, 64 districts, reviews, posts, communities, and topics.
- `GET|POST /api/admin` — Role-gated moderation dashboard endpoints for approving places, handling reports, issuing alerts, and updating sensitive cases.
