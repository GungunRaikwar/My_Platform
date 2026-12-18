# MyPlatform

A Next.js App Router preview that brings mobile plan comparison and entertainment
discovery together. The interface uses React, TypeScript, and regular CSS.

## Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Preview routes

- `/` — Homepage
- `/plans` — Active mobile plans from PostgreSQL
- `/movies` — Published movie catalog from PostgreSQL
- `/series` — Published series catalog from PostgreSQL
- `/watchlist` — Signed-in user's saved movies and series
- `/login` and `/signup` — Password authentication and public USER registration
- `/admin` — Server-protected management for providers, recharge plans, genres,
  movies, series, and episodes
- `/movies/[slug]` and `/series/[slug]` — Published title details and authorized playback
- `/privacy` and `/terms` — Legal page placeholders

Recharge plans, providers, public OTT catalogs, the homepage catalog, admin
management, and authenticated watchlists use PostgreSQL. Replace the legal
placeholders with reviewed content before launch.

## OTT and watchlist APIs

Public OTT routes return published content only:

- `GET /api/genres`
- `GET /api/movies` and `GET /api/movies/[slug]`
- `GET /api/series`, `GET /api/series/[slug]`, and
  `GET /api/series/[slug]/episodes`
- `GET /api/episodes`

Authenticated watchlist routes are user-scoped:

- `GET /api/watchlist` — list the signed-in user's published saved titles
- `POST /api/watchlist` — save one published `movieId` or `seriesId`
- `DELETE /api/watchlist/[itemId]` — remove an item owned by the signed-in user

Watchlist operations require an active signed-in account. Database uniqueness
constraints prevent duplicate saves; unpublished or unavailable titles are
not returned.

## Authorized video playback

Set `PUBLIC_VIDEO_ALLOWED_HOSTS` to a comma-separated list of exact HTTPS host
names that serve public, legally authorized media files, for example
`cdn.example.com,media.example.org`. Wildcards, insecure HTTP, credentials,
query strings, fragments, and formats other than MP4, WebM, and Ogg are
rejected. Video URLs are omitted from API responses unless they meet this
allowlist. Only use URLs that are cleared for public playback; do not put
signed/private URLs or storage credentials in content records.

No storage provider or paid service is bundled. Configure the host allowlist
and manage movie/episode `videoUrl` fields through the existing admin OTT APIs.

## Optional TMDB metadata discovery

The admin dashboard includes separate **Discover Movies** and **Discover Web
Series** tabs. Configure both variables in the server environment to enable
search; keep the token private and never use a `NEXT_PUBLIC_` variable:

```text
TMDB_API_ENABLED=true
TMDB_API_READ_ACCESS_TOKEN=<authorized TMDB API read access token>
```

The admin-only search endpoint is `GET /api/admin/tmdb/search`. Discovery
searches TMDB's official movie or TV API, then lets an administrator review
the returned metadata and match genres to existing MyPlatform genres before
import. Imports use the existing admin Movie/Series APIs, are created as
drafts, and do not import video sources or automatically create genres. Manual
content creation remains available when TMDB is disabled.

Before enabling TMDB or using its metadata and images, review the current TMDB
API terms and confirm that the intended use is permitted. Commercial use may
require a separate written agreement. The site footer includes the TMDB logo
and required attribution:

> This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
> otherwise approved by TMDB.

Manual content creation remains available without TMDB credentials.

## Recharge plan management

The admin page lists all plans and supports creating, editing, activating,
deactivating, and deleting them. These operations are served by admin-only APIs:

- `GET /api/admin/plans` — list all plans; optionally filter with `search` and
  `providerId` query parameters
- `POST /api/admin/plans` — create a plan
- `PATCH /api/admin/plans/[id]` — update a plan
- `DELETE /api/admin/plans/[id]` — delete a plan

Every admin API request rechecks the signed-in user's `ADMIN` role and active
status in PostgreSQL. The public `GET /api/plans` endpoint continues to return
only active plans belonging to active providers.

## Provider and OTT administration

The admin dashboard also manages provider records and OTT content:

- `/api/admin/providers` and `/api/admin/providers/[id]` — provider CRUD,
  activation, and safe deletion (providers referenced by plans cannot be deleted)
- `/api/admin/genres` and `/api/admin/genres/[id]` — genre CRUD with
  relationship-conflict handling
- `/api/admin/movies` and `/api/admin/movies/[id]` — movie CRUD and publication
- `/api/admin/series` and `/api/admin/series/[id]` — series CRUD and publication
- `/api/admin/episodes` and `/api/admin/episodes/[id]` — episode CRUD,
  publication, and series assignment

All of these routes require an authenticated, active `ADMIN` account. Public
catalog APIs return published content only.

Validate changes with:

```powershell
npx tsc --noEmit
npm run lint -- app/admin/page.tsx app/api/admin/plans/route.ts app/api/admin/plans/[id]/route.ts components/admin-dashboard.tsx components/admin-plan-manager.tsx components/recharge-api.ts lib/recharge-plan-validation.ts
npm run build
```

## Authentication setup

Set `AUTH_SECRET` to a cryptographically random secret and `AUTH_URL` to the
app's canonical origin (`http://localhost:3000` locally, or your HTTPS origin
in production). `DATABASE_URL` must point to the configured PostgreSQL
database. Auth.js uses an encrypted, HTTP-only session cookie with a seven-day
expiry. Cookies are secure in production over HTTPS. For self-hosted
deployments without `AUTH_URL`, set `AUTH_TRUST_HOST=true` only behind a trusted
host or reverse proxy.

On PowerShell, generate a secret for the current shell before starting the app:

```powershell
$secretBytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($secretBytes)
$env:AUTH_SECRET = [Convert]::ToBase64String($secretBytes)
$env:AUTH_URL = "http://localhost:3000"
npm run dev
```

Public signup always creates a `USER`. To create the initial administrator,
provide `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in the process
environment and run:

```powershell
$env:INITIAL_ADMIN_EMAIL = Read-Host "Initial admin email"
$securePassword = Read-Host "Initial admin password" -AsSecureString
$env:INITIAL_ADMIN_PASSWORD = (New-Object System.Net.NetworkCredential("", $securePassword)).Password
npm run admin:create
Remove-Item Env:\INITIAL_ADMIN_EMAIL, Env:\INITIAL_ADMIN_PASSWORD
```

The command hashes the password and never updates an existing account's role.
For protected API handlers, call `requireAdminApi` from `lib/admin-auth.ts` and
return its response when `authorized` is false. Admin page and API authorization
rechecks the user's current role and active status in PostgreSQL.

## Production preparation

Configure these variables in the deployment platform without committing their
values:

- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — Auth.js encryption secret
- `AUTH_URL` — canonical public HTTPS origin
- `AUTH_TRUST_HOST` — only when required by a trusted self-hosted proxy
- `PUBLIC_VIDEO_ALLOWED_HOSTS` — exact public media hostnames (optional)
- `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` — only for first-admin
  provisioning

Before deploying, configure the production database and review pending Prisma
migrations. Apply existing migrations with `npx prisma migrate deploy`, then
generate the client and build the application:

```powershell
npx prisma generate
npm run build
npm run start
```

Do not run development migrations against production. The application does not
seed sample content during deployment.
