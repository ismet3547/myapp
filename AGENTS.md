# Working in MyApp

- Use Node 24 and npm. Keep the lockfile and generated Supabase types current.
- Add SQL changes as migrations. Keep RLS and explicit grants with new tables and functions.
- Resolve owner identity from the verified session. Keep public reads anonymous and secret clients in server-only modules.
- Keep branding, limits, and route reservations centralized. Run the reserved-route regression test when adding a top-level route.
- Run lint, typecheck, unit tests and the relevant local Supabase tests. Update docs/IMPLEMENTATION_STATUS.md with observed results.
- Use local services for tests and seed data. Hosted migrations, public deployment, and paid resources require authorization.
