# Security

- Public reads use explicit column grants and RLS for published, unsuspended resources. Signed-in owners can read their own private rows. Public forms write through narrowly scoped server endpoints. The secret key is server-only.
- PostgreSQL enforces cross-account relationships, username uniqueness, entitlement counts, booking transitions, appointment exclusion, and inquiry idempotency. Administrator membership is managed in a private schema. Regular accounts cannot grant themselves staff privileges.
- Both Storage buckets are private. Upload intents expire and authorize a single staging path. Sharp fully decodes supported still images, strips metadata, and re-encodes to WebP. Public asset delivery rechecks visibility for each request. The cleanup job removes staged bytes after upload tokens expire.
- Public JSON writes enforce a canonical origin and bounded request bodies. PostgreSQL stores rate counters keyed by a time-limited HMAC. Auth callbacks accept an internal destination allowlist, and password recovery requires a signed proof bound to the verified recovery session.
- React renders authored text as escaped text. Link validation permits HTTPS URLs without credentials. The app builds email, telephone, and WhatsApp links from the appropriate validated values.
- Inquiry and booking records are owner-scoped. Notification emails contain minimal details. Analytics store event names, resource identifiers, referrer hosts, and pseudonymous session IDs. Maintenance retains analytics for 90 days.
- Account deletion disables visibility and owner access immediately. Cleanup waits for signed upload intents to expire when necessary, removes stored objects, and deletes the Auth identity. The database cascades removal of owned content and customer records.

Review [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/nextjs), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), and [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) when changing these boundaries.
