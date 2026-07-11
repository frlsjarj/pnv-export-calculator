# PNV Export Calculator

Production-oriented export pricing and quotation application for PureNest Ventures. The client is React/Vite on Vercel; authenticated APIs are root-level Vercel Functions backed by Neon Postgres through Drizzle ORM.

## Stack

- React 19, Vite and strict TypeScript
- Clerk authentication with one required organization
- Neon Postgres, Drizzle ORM and the Neon serverless HTTP driver
- Decimal.js shared pricing engine with server-authoritative quote recalculation
- Optional server-side Gemini proposals with a deterministic template fallback
- React PDF server rendering, expiring hashed share tokens, Upstash rate limiting and Sentry

## Local setup

1. Use Node 24 and run `npm ci`.
2. Copy `.env.example` to `.env.local` and fill in development Clerk, Neon and application values.
3. Create the Clerk organization, set `CLERK_ORGANIZATION_ID`, and add at least one `org:admin` member.
4. Run `npm run db:migrate` and `npm run db:seed`.
5. Run `npx vercel dev` so both Vite and `api/` functions are available.

Plain `npm run dev` runs only the Vite client and is useful for isolated UI work; API-backed flows need Vercel development mode.

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

Database commands:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Do not expose `DATABASE_URL`, `CLERK_SECRET_KEY`, `GEMINI_API_KEY`, Upstash credentials or Sentry server credentials through `VITE_*`. Only the Clerk publishable key and browser Sentry DSN are intentionally public.

See [production operations](docs/production-operations.md) and the [security model](docs/security.md) before deploying.
