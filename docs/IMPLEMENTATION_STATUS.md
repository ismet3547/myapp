# Implementation status

Verified locally on November 30, 2026 with Node 24, Supabase PostgreSQL 17, Mailpit, and Chromium. All four migrations were applied to the local database. The TypeScript types were generated from its public and private schemas.

## Delivered

| Slice | Features |
| --- | --- |
| Foundation and identity | Marketing, email authentication, password recovery, optional Google sign-in, resumable onboarding, profile editing and publication |
| Portfolio | Private direct uploads, validated WebP derivatives, drafts and publishing, tags, pinning, gallery, and post pages |
| Commercial workflows | Service and product listings, visitor inquiries, transactional booking state, private inbox, notes, and email outbox |
| Professional tools | Dashboard, live appearance preview, first-party analytics, QR codes, Free entitlements, export and deletion |
| Administration | Staff-only account and profile search, reports, categories, moderation with audit history, metadata and sitemap |

## Verification

| Check | Result |
| --- | --- |
| ESLint and strict TypeScript | Passed |
| Vitest unit tests | 8 passed |
| Vitest local Supabase integration tests | 6 passed |
| Playwright on the production build | 2 passed, desktop and mobile Chromium |
| Next.js production build | Passed |
| Supabase Advisors | Zero findings after consolidating read policies |
| npm audit, production dependencies | Zero vulnerabilities reported |

Playwright verified email registration from Mailpit, username availability, all five onboarding steps, profile publication, rejection of invalid image bytes, real photo upload and public delivery, service and product creation, anonymous booking receipt, saved appointment details, and a customer confirmation email in Mailpit.

Production smoke checks also verified the profile booking CTA, QR download, authenticated JSON export, denial of admin access to a regular professional, and live and persisted theme changes.

The integration suite verified cross-account authorization, draft and suspended-profile visibility, asset ownership, duplicate inquiry handling, concurrent username claims, appointment overlap prevention, and real analytics records.

Lighthouse 13.6.0 reported mobile performance of 97 and accessibility of 100 for the seeded `/maya-demo` profile on local `next start`, with simulated throttling in headless Chromium. The measured LCP was 1.9 seconds, CLS was 0.001, and total blocking time was 150 ms. The benchmark ran after the browser suite.

## Launch configuration

The local environment used the Supabase CLI native runtime because the Docker image set exceeded the workspace disk capacity. Hosted launch requires the canonical domain, an authorized Supabase project, Auth email templates and SMTP, a verified Resend sender, and scheduling for the job endpoint. Google OAuth requires its own provider configuration. These hosted integrations await staging verification.

The billing page displays Free entitlements and proposed Pro pricing. Paid checkout is deferred. The upload pipeline supports still JPEG, PNG, WebP, and AVIF. The public sitemap emits up to 50,000 entries.

## Windows setup follow-up

The environment setup command reports when Docker is unreachable or Supabase has yet to start. It preserves an existing `.env.local` file. Command-line fixtures covered the Windows named-pipe failure, missing stacks, successful configuration generation, and the existing-file guard. Linting, type checking, and all eight unit tests passed after the change.

The `dev:local` command now starts Supabase and prepares the environment before launching Next.js. A matching `.env.local` is reusable. Chromium verified the setup message on account pages with missing configuration and the full desktop signup-to-booking journey with local Supabase. Command fixtures verified startup failure, generation, reuse, and mismatched configuration protection. The six local integration tests passed.

## Immediate local signup

After restarting local Supabase, the Auth settings reported automatic email confirmation. The desktop Playwright journey reached onboarding directly from signup and continued through booking confirmation. Lint, type checking, and all eight unit tests passed. The booking concurrency check returned a PostgreSQL deadlock once and all six integration tests passed on an isolated rerun.
