# Testing

Use the local environment from the README. Integration tests create disposable accounts in local Supabase and use both the Data API and Storage. Browser tests verify that local signup creates a session immediately. They use separate authenticated and anonymous contexts and check the booking email in Mailpit.

- `npm test` verifies usernames, route reservations, slugs, money formatting, links, booking actions, consent validation, and accent contrast.
- `npm run test:integration` exercises database concurrency, publication, media ownership, RLS, Free entitlements, inquiries, booking acceptance, analytics, and moderation authorization.
- `npm run test:e2e` exercises the professional-to-visitor journey in desktop Chromium and a mobile Chromium viewport. Install the Playwright browser or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` for system Chromium.
- To exercise the confirmation flow, set `auth.email.enable_confirmations` to `true` in the local Supabase config, restart Supabase, and set `E2E_AUTH_CONFIRMATION=1` when running the browser tests. They follow the real confirmation link from Mailpit.
- `npm run lint`, `npm run typecheck`, and `npm run build` check the application contracts and production bundle.
- For a production server run `npm run build`, stop the development server, and run `E2E_PRODUCTION=1 npm run test:e2e`.
- For a profile benchmark use the local development seed, run the production server, and execute `npm run test:perf -- http://127.0.0.1:3000/maya-demo`. The Lighthouse JSON report contains the configured mobile throttling and measured scores.

See [implementation status](IMPLEMENTATION_STATUS.md) for observed results.
