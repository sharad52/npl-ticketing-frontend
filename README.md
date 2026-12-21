# NPL Tickets — Frontend

React 19 + Vite + TypeScript client for the Nepal Premier League ticketing API
(`../npl-ticketing-backend`). Fans pick a seat on a map of the ground, hold it
for 5 minutes, pay through a sandbox checkout, and get a gate pass with a QR
code that carries the server's HMAC signature.

## Run it

```bash
cp .env.example .env        # point VITE_API_BASE_URL at the backend
npm ci
npm run dev                 # http://localhost:5173
```

The backend must have inventory for `VITE_MATCH_ID`; seed it with
`uv run python -m scripts.seed_inventory --create-table` in the backend repo.
`http://localhost:5173` must be in the backend's `ALLOWED_ORIGINS`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run lint` | ESLint (incl. React hooks rules) |
| `npm run typecheck` | `tsc -b` |
| `npm test` | Vitest + Testing Library (jsdom) |
| `npm run test:coverage` | Tests with V8 coverage |
| `npm run build` | Type-check and production build to `dist/` |

## How it fits together

- `src/api/` — axios client with single-flight token refresh. When a refresh
  fails it clears tokens and fires `npl:auth-expired`; `AuthContext` listens and
  signs the user out without a page reload. `errors.ts` turns API errors into
  sentences a fan can act on.
- `src/pages/MatchBookingPage.tsx` — loads match, seats and your bookings;
  polls seats every 20 s while visible; restores your hold after a reload
  (`held_by_me` from the server). One idempotency key per hold, reused across
  payment retries, so a timed-out request that actually succeeded is never
  charged twice.
- `src/lib/seatLayout.ts` — groups seats into stands from keys shaped
  `ZONE#<code>#ROW#<row>#SEAT#<n>` and places them around the ground
  (VIP north, CORP south, WEST, EAST; anything else is listed below).
- `src/hooks/useSeatCountdown.ts` — counts against a fixed deadline, so it
  stays right when a background tab throttles timers.
- Tickets come from `GET /bookings/me`. Nothing about purchases is kept in
  `localStorage`.

## Design

Dark ink neutrals for a floodlit ground, one orange accent for the action that
matters, and colour saved for two moments: the ground (turf, pitch, rope) and the
paper gate pass with its perforated stub. Type is Figtree with JetBrains Mono for
seat codes and figures, both self-hosted via Fontsource. Icons are lucide.

## Deploy

`Dockerfile` builds static assets (`VITE_API_BASE_URL` and `VITE_MATCH_ID` are
build args) and serves them from nginx with SPA fallback, immutable asset
caching and baseline security headers (CSP, `nosniff`, `frame-ancestors 'none'`).
Narrow the CSP `connect-src` to your API origin in production.
