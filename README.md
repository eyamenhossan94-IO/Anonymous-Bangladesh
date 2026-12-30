# Anonymous Bangladesh

**Your Voice. Your Place. Your Bangladesh.**  
*Discover. Share. Connect. Stay Informed.*

Anonymous Bangladesh is a community map, place review platform, and pseudonymous forum built for people across Bangladesh. The idea is straightforward: folks should be able to look up a tea stall in Dhanmondi, check how safe a bus stop feels at 9 PM, or talk openly about campus and career issues without tying every opinion to their real name or email address.

## What is inside right now

This repository contains the Phase 1 full-stack application along with core Phase 2 and Phase 3 foundations:

- **Separated Identity & Auth**: Email/password registration with Argon2id hashing (`@noble/hashes`), HTTP-only database-backed sessions, email verification tokens, login lockout after repeated failures, and a multi-step onboarding flow.
- **Discover Bangladesh Map**: Interactive Leaflet map with OpenStreetMap tiles, marker clustering, simplified GeoJSON overlays for all 8 divisions, 64-district filters, budget presets, mood tags, and a "Near Me" locator.
- **Add Place & Duplicate Check**: Pin-drop submission form that checks for nearby listings within 250 meters before queuing new places for reviewer approval.
- **Trust-Ranked Reviews**: Reviews sorted using `R = (0.30 * T) + (0.25 * H) + (0.20 * V) + (0.15 * D) + (0.10 * F)`, with visible plain-English explanations, visit confirmations, and anti-self-vote checks.
- **Bangladesh Reputation System (BRS)**: Transactional points ledger, 6 progression tiers (`New Explorer` up to `Community Ambassador`), and badge unlocks driven by real database counts.
- **Safe Bangladesh ("Know Before You Go")**: Time-of-day safety feedback (`MORNING`, `AFTERNOON`, `EVENING`, `NIGHTTIME`), four honest labels (`GREEN`, `YELLOW`, `RED`, `GREY`), safety map layer, and private concern reporting.
- **Community Feed & Civic Spaces**: Standard feed, Confession Zone, expiring Whisper Mode posts, polls, Communities, Voice of Bangladesh discussions, Bangladesh Pulse, private/anonymous inbox messaging, Saved Collections, Trip Planner, and Report & Expose.
- **Role-Based Moderation**: Separate permissions for place reviewers, content moderators, safety moderators, and sensitive report handlers, backed by an audit trail.
- **Bilingual UI & Theme**: English and Bengali toggle plus Dark, Light, and System themes.

## Local Setup

### 1. Prerequisites

- Node.js 20 LTS or newer
- PostgreSQL 15+ with the **PostGIS** extension installed

### 2. Install packages

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and random secrets:

```bash
cp .env.example .env
```

Key variables:
- `DATABASE_URL`: Postgres connection string with PostGIS enabled.
- `SESSION_SECRET` / `CSRF_SECRET`: 64-character random hex strings.
- `APP_URL`: `http://localhost:3000` locally, or your production domain.
- Optional integrations (`GOOGLE_CLIENT_ID`, `SMTP_*`, `CLOUDINARY_*`, `S3_*`, `TURNSTILE_*`): leave blank locally if you are testing without external accounts. See `docs/ARCHITECTURE.md` for details.

### 4. Run migrations and seed demo data

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

Seeded demo accounts (for local testing only):
- Super Admin: `admin@anonymousbd.local` / `AdminPass123!`
- Place Reviewer: `reviewer@anonymousbd.local` / `MemberPass123!`
- Safety Moderator: `hidden@anonymousbd.local` / `MemberPass123!`
- Member: `foodhunter@anonymousbd.local` / `MemberPass123!`

### 5. Start the dev server & run tests

```bash
npm run dev
npm test
```

Open `http://localhost:3000` in your browser.

## Quality Checks

Run the automated checks before opening a pull request:

```bash
npm run check
npm run build
```

For a clean database schema setup, run `npx prisma generate` after installing dependencies or changing `prisma/schema.prisma`.

Before submitting a change, also review `CONTRIBUTING.md` for the repository's
branch, validation, and commit expectations.

## Deploying to Production

1. Provision a managed PostgreSQL database (Neon, Supabase, RDS, or Railway) with PostGIS enabled (`CREATE EXTENSION IF NOT EXISTS postgis;`).
2. Deploy the Next.js app to Vercel and set all production environment variables (`DATABASE_URL`, `APP_URL`, `SESSION_SECRET`, `CSRF_SECRET`, plus SMTP and cloud media credentials).
3. Run `npx prisma migrate deploy` during your release step.
4. Change or remove all seeded demo accounts before opening registration to the public.
