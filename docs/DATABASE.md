# Database

Supabase Auth owns email identities and passwords. `profiles.owner_id` is a unique relationship to `auth.users`. Public content references an owning profile through composite keys. A constrained username column and reserved-name trigger handle normalization and concurrent signup. Table-specific slugs are unique per profile.

The schema includes profiles, categories, appearance settings, contacts, social links, posts, services, products, media and their attachments, inquiries, bookings, notes, analytics, reports, moderation actions, and entitlements. The private schema holds staff memberships, plan limits, reserved names, rate counters, and maintenance jobs.

Composite foreign keys prevent cross-profile attachments. Price values use integer minor units and an ISO currency code. Confirmed times use `timestamptz`. A GiST exclusion constraint prevents overlapping accepted or completed appointments for the same professional. `inbox_items` is a security-invoker view with a single booking status projection. In the inbox, a cancelled booking belongs to the Declined filter and retains its Cancelled booking label.

SQL migrations in `supabase/migrations` bootstrap the schema and categories. Apply locally with `npx supabase migration up`. Generate the committed API and private schema types with `npm run db:types`. Published indexes cover username lookups and content ordering. Owner, inbox, and analytics indexes support the corresponding dashboard reads.
