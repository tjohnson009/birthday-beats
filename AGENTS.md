<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Birthday Beats

## What This Is

Web app that finds the #1 Billboard Hot 100 song on any birthdate trackable back to when Billboard data was collected.
Shows song info, album art, and playback via a Spotify 30-second preview,
falling back to an embedded YouTube video when Spotify has no preview.

## Tech Stack

Next.js (App Router), TypeScript, Tailwind, Spotify Web API, YouTube Data API.
Deployed on Vercel at www.birthdaybeats.net (birthdaybeats.net redirects there, and
birthday-beats.vercel.app serves the same site). The main address lives in one place: `SITE_URL` in `src/lib/share.ts`. `PRINTED_SITE` next to it is the form printed on pictures ("BirthdayBeats.net"), and a test keeps the two naming the same site.

## Architecture

Single Next.js app — no separate backend. API routes make all external API
calls server-side; the frontend only ever sees our own normalized JSON shape,
never raw Spotify/YouTube response objects.

Application code lives under `src/` (`src/app/`, `src/lib/`, `src/components/`).
The `@/*` import alias maps to `./src/*`. Config files, `public/`, `data/`,
and `.env.local` stay at the project root.

## Key Files

- `src/app/api/song/route.ts` — takes a date, returns the #1 song + metadata
- `src/app/api/callback/route.ts` — Spotify OAuth callback (post-MVP only)
- `src/lib/spotify.ts` — Client Credentials token management + track search
- `src/lib/billboard.ts` — local Billboard dataset lookup (`getNumberOneSong`)
- `src/lib/youtube.ts` — YouTube music-video search (preview fallback)
- `src/app/17/page.tsx`: the 17th-birthday trend page (`BirthdayBeats` with `trend`)
- `src/lib/share.ts` + `src/app/api/share-image/route.tsx`: story-size share image (next/og), chart data only, year only.
  The birthday and 17th birthday pictures come in four styles and eight colors, drawn by `src/app/api/share-image/cards/`
  and picked in the share sheet (`src/components/ShareSheet.tsx`)
- `src/lib/spotifyGuard.ts`: Redis-counted Spotify budget (500 calls / 3 h site-wide, 10 lookups / min per visitor)
- `src/scripts/prefillSongCache.ts`: slow cache head start through the live site's guard (`npm run prefill:cache`)
- `data/` — Billboard Hot 100 dataset (gitignored if large)
- `data/spotify-overrides.json` — per-song fixes for Spotify searches the rules get
  wrong: a corrected `artist`/`title` for the query, or a pinned `trackId`
- `src/scripts/buildFamousData.ts`: rebuilds the bundled Wikidata birthday search (`npm run build:famous`)
- `data/famous.json`: searchable famous birthdays, one person per line: the worldwide top 4,000 by Wikipedia
  languages plus every American with 15+ Wikidata sitelinks (big US names like NFL players fall short worldwide)
- `data/famous-excludes.json`: manual exclusions by Wikidata id
- `src/app/api/famous/route.ts` + `src/lib/famous.ts`: local name search and normalized results
- `src/components/HeaderSearch.tsx` + `FamousSearch.tsx`: the famous birthday search in the header on every page (a bar
  from 768px, a magnifying glass and panel on phones). A pick on /17 or About opens `/?famous=<Wikidata id>`, and the
  home page asks `/api/famous?famous=` who that is, so no address can put another name on the page
- `src/lib/lookupSource.ts`: where each saved song lookup came from (the `events` table's `source` column), so the
  stats can keep to dates people picked for themselves

## Key Decisions & Constraints

- MVP uses Spotify's **Client Credentials** flow only — no user login.
  User OAuth (Web Playback SDK) is post-MVP and limited to 5 allowlisted
  users under Spotify's 2026 Development Mode rules.
- Billboard charts are weekly: match a birthday to the nearest chart date
  **on or before** it (charts are dated Saturdays). Off-by-one prone — test
  with known dates.
- Spotify's dev-mode API no longer returns `preview_url` (or `popularity`)
  at all — verified against the live API, Aug 2026. Playback: use the Spotify
  embed iframe (`https://open.spotify.com/embed/track/{id}`, only needs the
  track id) as primary, YouTube as fallback.
- Spotify search: build `q` as `track:<title> artist:<artist>` with plain
  spaces (via `URLSearchParams`). Literal `+` characters in the query return
  zero results. Search fuzzy-matches "and"↔"&" fine.
- YouTube search costs 100 quota units of a 10,000/day budget (~100
  searches/day). Cache resolved results per chart week so repeat lookups
  cost zero API calls.
- YouTube's `videoEmbeddable` filter is not enough: Vevo blocks playback on
  sites it hasn't approved and the Data API still reports those videos as
  embeddable (verified Oct 2026, "A Bar Song (Tipsy)"). Search with
  `videoSyndicated=true` + `regionCode=US`. The only way to detect a
  blocked video after the fact is to load the embed in a real browser with
  the site as referrer.
- Spotify's dev-mode rate limit is per DEVELOPER ACCOUNT, not per app (both
  dashboard apps share it): roughly 700 requests in a ~3 h window, then a
  3-hour lockout that takes the live site down. Never run bulk searches
  from this account; keep any batch under ~100 calls/hour (a 1,195-song
  audit at 30 s/song ran clean). Fix single songs via `spotify-overrides.json`.
  The site enforces this with `spotifyGuard.ts`, which fails closed: if Redis errors, no Spotify call is made.
- Secrets live in `.env.local` (`SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`,
  `YOUTUBE_API_KEY`) — never commit them.
