# Security model

- All internal UI routes require Clerk sign-in and an active organization. Admin pages are hidden from members and independently enforced by APIs.
- API tokens are verified using the Clerk secret and configured authorized parties. Organization, actor and role always come from token claims.
- Every database query is scoped by the internal organization UUID. Selected freight details are read from the organization's active rate and snapshotted into the quote.
- Zod strict schemas reject unknown input fields and bound strings, numbers, percentages, arrays and request bodies. Critical financial and relationship constraints are repeated in Postgres.
- Mutations enforce an exact same-origin allowlist. CSP blocks framing, objects and `unsafe-eval`; additional headers disable MIME sniffing and sensitive browser capabilities.
- Public share tokens contain 256 random bits. Only SHA-256 hashes are stored; links expire, can be revoked and expose a customer-only projection.
- PDFs are rendered from React text nodes on the server. User values are not inserted into executable HTML.
- Gemini receives only customer-facing quote facts. The key remains server-only, generation is rate-limited and template fallback is automatic.
- Browser storage is reserved for non-sensitive presentation preferences. Quotes, settings, freight rates and API keys are not persisted in IndexedDB or localStorage.

Before production, validate Clerk/Sentry origins in staging and narrow the CSP if the configured Clerk custom domain permits it. Run `npm audit --omit=dev --audit-level=high`; current Drizzle CLI advisories are development-only and should be monitored for an upstream release.
