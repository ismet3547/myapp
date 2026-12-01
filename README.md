# MyApp

MyApp gives independent professionals a public page for their work, services, and products. Visitors can send inquiries without an account. Professionals manage requests and confirm appointments in a private workspace.

The application uses Next.js App Router, React, strict TypeScript, Tailwind, Lucide, Supabase PostgreSQL/Auth/Storage, Zod, React Hook Form, Sharp, Resend, Vitest, and Playwright.

## Local setup

Install Node 24, npm, and a running Docker engine. From this repository:

```bash
npm ci
npm run dev:local
```

On Windows, open PowerShell in the cloned or extracted `myapp` folder. Open Docker Desktop in Linux containers mode and wait for the engine to start. Check that `node --version` reports `v24.x` and `docker info --format '{{.OSType}}'` prints `linux`. If you use fnm, switch with `fnm install 24` followed by `fnm use 24`.

```powershell
npm.cmd ci
npm.cmd run dev:local
```

`dev:local` starts Supabase, creates or reuses the matching `.env.local`, and launches Next.js after Supabase is ready. If the error mentions `dockerDesktopLinuxEngine`, wait for Docker Desktop to start and rerun `docker info`. If Supabase itself fails to start, the command displays its error and stops there.

Open [MyApp locally](http://127.0.0.1:3000). Use the same origin in the address bar so the configured Auth redirects and request origin checks match. Local signup takes you directly to onboarding. Restart local Supabase after changing its Auth settings. Open [Mailpit](http://127.0.0.1:54324) to inspect password reset and booking emails. `npm run env:local` creates the ignored `.env.local` from local stack credentials and generates two independent local secrets. Preserve that file across restarts.

For SQL changes use `npx supabase migration new <name>`, add the SQL, apply it locally with `npx supabase migration up`, and run `npm run db:types`. The initial stack applies the committed migrations. `npx supabase db reset` recreates the local database and removes its data.

For the optional native Supabase CLI runtime, run `SUPABASE_EXPERIMENTAL_STACK=1 npx supabase stack start --runtime native -x realtime,functions,studio,analytics,pooler`, then `SUPABASE_EXPERIMENTAL_STACK=1 npm run env:local` once and `npm run dev`. Prefix local Supabase database commands with `SUPABASE_EXPERIMENTAL_STACK=1` when using this runtime.

## Demo data

```bash
npm run seed:dev
```

Open `/maya-demo` to see a persisted development profile. Its local account is `maya@example.test` with password `myapp-local-demo-only`, or set `DEMO_PASSWORD` before first seeding. The seed command requires a loopback Supabase instance. Marketing examples are labeled demonstrations and live under `/examples`.

## Configuration

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Canonical app origin for callback URLs, origin checks, and sharing |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase API and publishable key |
| `SUPABASE_SECRET_KEY` | Server-only key for validated writes, Auth administration, and private Storage |
| `APP_SECRET` | At least 32 characters for request signatures and pseudonymous digests |
| `CRON_SECRET` | At least 32 characters for server-only scheduled jobs |
| `SUPABASE_STORAGE_URL` | Optional override for the direct resumable upload origin |
| `EMAIL_TRANSPORT`, `EMAIL_FROM`, `RESEND_API_KEY` | Transactional email transport, sender, and hosted API key |
| `MAILPIT_URL` | Local Auth and notification inbox |
| `GOOGLE_AUTH_ENABLED` | Enables Google sign-in after configuring the Supabase provider |
| `SUPPORT_EMAIL` | Support and legal contact |

See [the environment template](.env.example) and [deployment configuration](docs/DEPLOYMENT.md).

## Test and build

```bash
npm run lint
npm run typecheck
npm test
npm run test:integration
npx playwright install chromium
npm run test:e2e
npm run build
npm run start
```

Integration and browser tests require the running local stack. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a system Chromium. See [testing](docs/TESTING.md) and [implementation status](docs/IMPLEMENTATION_STATUS.md) for the verified results.

## Project structure

- `src/app` contains marketing, authentication, public profiles, dashboard, admin, and API routes.
- `src/components` contains the profile renderer, form controls, editors, and shared interface elements.
- `src/lib` contains validation, database clients, actions, notifications, and generated schema types.
- `supabase` contains migrations, local configuration, and Auth templates.
- `tests` and `scripts` contain verification and local development tools.

## Deployment and limits

The Node.js app is Vercel-compatible. See [deployment](docs/DEPLOYMENT.md) for environment setup, migrations, Auth redirects, email, and maintenance. The beta uses Free entitlements and request-based appointments. Checkout, calendar synchronization, and native video are later milestones. Supported uploads are still JPEG, PNG, WebP, and AVIF up to 10 MB per file. Usernames are permanent. The interface ships in English.
