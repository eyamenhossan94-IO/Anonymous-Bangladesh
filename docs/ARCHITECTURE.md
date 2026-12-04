# System Architecture & Roadmap Notes

## Directory Layout

- `prisma/` — Normalized PostgreSQL + PostGIS schema, SQL migration (`20261205000000_init`), and seed script.
- `src/app/` — Next.js App Router pages and REST API route handlers (`src/app/api/*`).
- `src/components/` — Reusable UI primitives (`ui/`), layout shell (`layout/`), providers, and the dynamic Leaflet map (`map/`).
- `src/data/` — Bangladesh 8 divisions, 64 districts with coordinates, division GeoJSON boundaries, and place category configs.
- `src/lib/` — Domain engines for BRS reputation, Trust Ranking, Safe Bangladesh aggregation, duplicate place detection, Argon2id password hashing, RBAC permissions, rate limiting, and image EXIF stripping.
- `tests/` — Vitest suite covering auth hashing, privacy projections, RBAC boundaries, BRS calculations, Trust Ranking, safety aggregation, duplicate detection, and input validation.

## Why Private and Public Tables Stay Separate

One core requirement in this project is keeping someone's login email, phone number, password hash, and security logs out of reach of ordinary application queries. The `users` table holds private credentials and account status, while `anonymous_profiles` holds only the chosen pseudonym, avatar preset, bio, home district, and BRS metrics. Public endpoints project through `toPublicProfile()` in `src/lib/auth/session.ts` and never join email or phone fields.

## Spatial Data Approach

Each `places` record stores standard `latitude` and `longitude` columns alongside a PostGIS `geography(Point, 4326)` column (`geoPoint`) backed by a `GIST` spatial index and a PostgreSQL trigger (`trg_sync_place_geopoint`). That lets Prisma queries work smoothly out of the box while allowing fast radius and bounding-box spatial queries in PostGIS as the dataset grows.

## External Services Requiring Configuration

The codebase implements clean interfaces for external integrations without faking live connections when credentials are absent:

1. **Email Delivery (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`)**: When `SMTP_HOST` is blank in local development, registration logs the verification link to the server console and displays a local verification button so developers can test the +20 BRS onboarding flow. Configure SMTP credentials for real emails.
2. **Cloud Media Storage (`MEDIA_STORAGE_PROVIDER`, `CLOUDINARY_*` or `S3_*`)**: Images are validated via magic bytes and stripped of EXIF/GPS chunks in `src/lib/media/exif-strip.ts`. Locally they are written to `public/uploads/`. Selecting `cloudinary` or `s3` requires setting the corresponding provider keys.
3. **Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) & Turnstile (`TURNSTILE_*`)**: Environmental placeholders are defined in `.env.example`; wire your OAuth callback route and Turnstile site verification before enabling social login in production.

## Remaining Tasks for Later Phases

- Full WebSocket push server for live chat typing indicators and instant notification badges (currently served via standard REST polling/refresh).
- Video transcoding pipeline and size/duration enforcement for cloud-hosted video clips.
- Automated anomaly clustering for coordinated review rings across IP/device fingerprints.
- Business representative verification workflow for verified business replies.
