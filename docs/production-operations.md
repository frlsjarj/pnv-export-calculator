# Production operations

## Environment separation

Create independent Clerk instances and Neon branches/databases for development, preview/staging and production. Never point preview deployments at the production database. Set environment variables at the matching Vercel scope.

Required variables:

- `VITE_CLERK_PUBLISHABLE_KEY`: public key for the environment's Clerk instance.
- `CLERK_SECRET_KEY`: server-only Clerk secret.
- `CLERK_ORGANIZATION_ID`: the only Clerk organization accepted by the API.
- `CLERK_AUTHORIZED_PARTIES`: comma-separated exact application origins accepted as Clerk token authorized parties.
- `DATABASE_URL`: pooled Neon connection string with TLS.
- `APP_ORIGINS`: comma-separated exact origins allowed to mutate the API.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: required in production for share and AI rate limits.

For local `npx vercel dev`, allow both `http://localhost:3000` and `http://localhost:5173`; use only the deployed preview/production origins in their respective Vercel environments.

Optional variables are `GEMINI_API_KEY`, `GEMINI_MODEL`, `SENTRY_DSN` and `VITE_SENTRY_DSN`. Without Gemini, proposals use the server template.

The current function region is `sin1`, intended for a Neon database provisioned in Singapore. Change `regions` in `vercel.json` if the production database is provisioned elsewhere; functions and the database should be colocated.

## Clerk setup

Create one organization for PNV and disable personal workspaces for this application. Use Clerk's default organization roles:

- `org:admin`: settings, reference items, freight rates, deletion/restoration, and team management.
- `org:member`: quote and proposal work; only their own drafts can be deleted.

The API derives user, organization and role from the verified session token. Never add these values to client request bodies.

## Database release

For a new environment:

1. Provision the Neon database through the Vercel Marketplace and capture its region.
2. Set `DATABASE_URL` in that environment only.
3. Run `npm run db:migrate` against the target database.
4. Set `CLERK_ORGANIZATION_ID` and run `npm run db:seed` once.
5. Verify `/api/health` returns database status `ok`.

Commit generated SQL under `drizzle/`. Review it before merging. Use expand/contract migrations: deploy additive schema first, then application code, then remove obsolete columns in a later release. A Vercel rollback must remain compatible with the migrated schema.

## Promotion checklist

1. Apply migrations and seed to a fresh staging branch.
2. Run CI and authenticated Playwright smoke flows in staging.
3. Verify CSP with the real Clerk frontend API, Sentry and asset origins.
4. Check quote recalculation, freight snapshots, proposals, PDF output, public sharing/revocation, accessibility and responsive layouts.
5. Enable and verify Neon backups/PITR for the selected plan.
6. Configure Sentry alerts, Vercel function alerts and Neon database alerts.
7. Rehearse application rollback and database point-in-time restore.
8. Promote the accepted commit and environment configuration to production.

## Backup and restore

Use Neon branch restore or PITR according to the subscribed plan. Before a restore, stop or restrict writes, record the incident window and preserve audit/log evidence. Restore into a new branch first, validate quote counts and recent records, then switch `DATABASE_URL` through a controlled deployment. Do not overwrite the affected branch until validation is complete.

## Incident response

1. Triage Sentry, Vercel request logs and Neon metrics using the response `X-Request-ID`.
2. Revoke affected share links or Clerk sessions; rotate exposed server credentials immediately.
3. Disable Gemini by removing `GEMINI_API_KEY` if AI behavior is involved; template proposals remain available.
4. Roll back the Vercel deployment when the previous application version is schema-compatible.
5. Restore the database only for confirmed data corruption, using the backup procedure above.
6. Document scope, timeline, affected records, remediation and follow-up controls.

## Observability

Server logs contain method, API path, status, duration and request ID without quote content or secrets. Monitor function error rate/latency, Neon query latency and connection errors, rate-limit responses, AI fallback rate and `/api/health`. Audit events record organization mutations without storing credentials.
