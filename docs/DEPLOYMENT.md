# Deployment

Deploy only after the project operator authorizes the environment, migrations, and infrastructure costs. Use a Node 24 Vercel project and a Supabase project near the application region. Run the production build with the target environment variables in place.

1. Set the variables from `.env.example` in the target environment. Use distinct secrets across development and production. Set `APP_URL` to the exact HTTPS origin. Set the support and sender identities to real, monitored addresses.
2. Review and apply the committed database migrations to the authorized Supabase project. Use explicit Data API grants and keep the `private` schema outside the exposed schemas.
3. Configure Supabase Auth to require email confirmation. Set the Site URL, allow the exact `/auth/callback` redirect, and install the confirmation and recovery templates from `supabase/templates`. Configure custom SMTP for Auth mail. Enable the optional Google provider in Supabase before setting `GOOGLE_AUTH_ENABLED=true` in the app.
4. Verify a domain in Resend and configure `EMAIL_TRANSPORT=resend`, `EMAIL_FROM`, and `RESEND_API_KEY`. Local Mailpit is intended for development.
5. Schedule an authenticated `POST /api/internal/jobs` every five minutes via an authorized scheduler. Supabase Cron with `pg_net` and Vault is one option. Store the full jobs endpoint and bearer token in Vault, then run `net.http_post` with the `Authorization: Bearer <CRON_SECRET>` header. Verify successful responses and monitor job failures and queue age. No scheduler is created by the schema migrations.
6. Finalize the terms and privacy copy with the details of the service operator. Verify public pages, booking email, and admin access in a dedicated staging project before a public launch.

## First administrator

An authorized database operator can assign a registered user by UUID using `insert into private.admin_memberships (user_id) values ('<auth-user-uuid>');`. Review the account identity before running the statement. Removing that row revokes staff access on the next request.

## Monitoring

Audit moderation activity in the admin interface. Watch for job failures, elevated API errors, storage growth, and Auth delivery failures in the selected production environment. Bounded notification retries stop inside Resend’s idempotency window. Account deletion retries until cleanup completes.
