# Architecture

MyApp is a single Next.js App Router application running on Node.js. Server Components read from Supabase. Client components handle the editors, image transfer progress, sharing, analytics collection, and inquiry forms. Zod validates inputs at server boundaries. Public routes use a cookie-free Supabase client and owner-facing reads use a verified session with RLS.

Server Actions handle dashboard mutations. Narrow, service-role-only PostgreSQL functions take the authenticated owner or administrator from the server. They hold profile or inquiry locks for multi-row operations. Public JSON handlers check the canonical request origin, validate their payloads, and invoke service-role-only functions after a persistent rate check.

Media uploads reserve a random object path and transfer directly to a private staging bucket using TUS. A Node.js handler validates actual image bytes and generates WebP derivatives. Public media requests re-read the database publication gate and return private, uncached bytes. Owner previews check ownership and use 45-second Storage links.

PostgreSQL stores inquiries, booking details, and email jobs together. Jobs use short leases and idempotency keys to recover from retryable failures. A scheduled call to the application handles retries, expiry, and storage cleanup. Publication, reports, and accepted bookings feed real first-party aggregates.

The app centralizes the public brand and URL configuration, currency and time formatting, language-specific display labels, and editable theme tokens. English is the first interface locale.
