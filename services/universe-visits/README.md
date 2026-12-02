# Optional shared visits service

This service is provided as source and is **not deployed or connected by default**. Content/connection growth and all exploration work without it. A real shared count requires a persistent backend beyond GitHub Pages.

## Enable after reviewing a deployment

1. Use a Cloudflare account with Workers and D1. Install the official Wrangler CLI (v4.36+ for the rate-limit binding).
2. Copy `wrangler.example.jsonc` to `wrangler.jsonc` in this directory. Create a D1 database and replace `database_id` with its returned ID. Keep `ALLOWED_PLANETS` synchronized with published universe destinations.
3. Store a randomly generated secret of at least 32 characters with `wrangler secret put HASH_SECRET`; never put the secret in the website JSON, source code or public config.
4. Apply `migrations/0001_visits.sql` with Wrangler's D1 migrations command. Deploy only after choosing the account and reviewing any provider terms/charges.
5. Verify GET `/snapshot`, same-origin POST `/visit`, duplicate rejection through the database unique key, invalid-origin behavior and the configured rate limit.
6. Set the deployed HTTPS origin as `content/universe.json` → `metrics_endpoint` through the existing CMS/review flow. Rebuild the universe export. No API key belongs in that field.

The example schedules daily cleanup of deduplication rows older than 35 days. Aggregate totals remain. The client counts a foreground stay of 15 seconds or a deliberate content interaction. Repeated visits from an anonymous browser identity count once per world per Taipei day. Neither the client nor this service claims to identify unique people.

## Data and behavior

Only `(day, planet, HMAC)` deduplication keys and aggregate totals are stored in D1. Hash input is salted, date-scoped and planet-scoped, so raw client IDs and IP addresses do not enter the database. The rate limiter receives a separate day-scoped HMAC. The origin allowlist is a CORS policy, not authentication. Client participation and rate limiting reduce accidental duplicates and basic abuse; advanced fraud detection is out of scope.

`tests/universe-visits.test.cjs` runs the HTTP handler against actual in-memory SQLite, including the same migration and trigger. Cloudflare deployment/bindings and real traffic still require deployment-level verification.

Official implementation references:
- https://developers.cloudflare.com/d1/worker-api/prepared-statements/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
