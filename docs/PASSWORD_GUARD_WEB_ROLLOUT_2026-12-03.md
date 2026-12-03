# Web password-guard rollout — 2026-12-03

## Purpose

The Flutter release candidate has been updated to use the server-enforced `password-guard` Edge Function, but the function is not yet deployed to production. The web app previously checked HIBP in the server action but then called Supabase Auth directly for signup and password changes. That direct path would be rejected once the database attestation triggers are enabled.

This PR adds the same server-side password-guard path to the web app behind a server-only feature flag.

## Rollout order

1. Merge and deploy the web client with `MORT_PASSWORD_GUARD_ENABLED` unset/false. The web server actions still use direct Auth during this staged period, but they enforce the shared 12-character, complexity, UTF-8 byte-limit, email-exclusion, and HIBP checks locally.
2. In production Supabase, create one cryptographically random secret of at least 32 characters in Vault as `mort_password_attestation_secret`.
3. Configure the exact same secret as the `MORT_PASSWORD_ATTESTATION_SECRET` Edge Function secret. Do not paste it into source control, tickets, chat, or build logs.
4. Deploy the `password-guard` Edge Function with JWT verification disabled only because its handler enforces authentication for password updates and the signup action is intentionally public.
5. Verify the function in a production-safe smoke test using a synthetic, non-real account and confirm no attestation value is persisted in `auth.users` or `auth.identities`.
6. Confirm the current Flutter release candidate and web deployment both route password signup/reset through the guard. Old mobile builds that call Auth directly will be rejected after the DB trigger is enabled.
7. Only then apply the server-enforced password-attestation migration and enable `MORT_PASSWORD_GUARD_ENABLED=true` in Vercel production.
8. Run signup, email confirmation, password reset, password update, recovery-session, replay, direct-Auth-bypass, rate-limit, and HIBP-unavailable tests.

## Safety boundaries

- The feature flag defaults off; this PR does not change production behavior by itself.
- When enabled, there is no fallback to direct Auth if the Edge Function is unavailable or misconfigured.
- The web client sends only the public/publishable key and, for password updates, the current user's access token. It never sends a service-role key.
- The password and bearer token are never placed in URLs or application logs.
- The DB migration must not be applied until the function secret is configured and all supported clients are updated. The existing Android AAB must remain untouched; a new QA/release artifact is required for the guarded Flutter client.
