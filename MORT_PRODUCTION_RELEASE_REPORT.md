# MORT Web Production Release Report

**Branch:** `integration/mort-web-single-pr-2026-12-03`

**PR:** [mortapp/mort-web#48](https://github.com/mortapp/mort-web/pull/48)

**Latest code commit:** `0b44d9fcc86155146fb69255ab761852c783e444`

**Preview project:** `mort-web`

**Verified preview:** https://mort-i439t8jrs-mortapphelp-7067s-projects.vercel.app

**Verification deployment:** `dpl_FB1E5zgBGnmN1R1pLqMZHMyEgQUi`

## Pages completed

- Public homepage
- Public safety page
- Public legal route set
- Login
- Signup
- Password reset
- Password update
- Account deletion
- `/app` protected entry
- Teen, adult, guardian, and admin route surfaces
- Marketplace, messaging, profile, verification, safety, reporting, support, and account settings source surfaces
- Branded 404 and sanitized error boundaries

The protected route inventory already exists in the integration branch. Remaining live role-only behavior is backend-account-gated and is documented below.

## Role isolation

Server-side role boundaries remain enforced by `requireAuthenticatedUser`, `requireUser`, and `requireRole` in `lib/auth.ts`.

Verified in source and contract tests:

- Ordinary roles retain DOB and active-account gates.
- Staff authorization requires the caller-bound `mort_current_staff_roles_v1` RPC.
- Profile role values cannot grant staff access.
- Same-origin redirects preserve only `/app` destinations.
- Adult-only payment actions re-check adult role on the server.
- Verification, guardian, and marketplace actions retain backend-RPC boundaries.

Live four-role cross-account testing still requires authorized teen, adult, guardian, and staff accounts. No live identity or role account credentials were available for this run.

## Functional test results

- Dependency install: passed
- Production contract suite: 88/88 passed
- TypeScript typecheck: passed
- ESLint: passed with 0 errors and 2 existing warnings
- Production build: passed
- Legal publication hash verification: passed
- Production dependency audit: 0 vulnerabilities
- GitHub exact-head CI: passed
- Vercel exact-head preview: passed and READY
- Live preview route smoke: passed
- Expanded direct teen/adult/guardian/admin/profile/messages/verify/safety/payment route smoke: passed
- Password recovery submission: browser UI submitted and returned to login with generic recovery handling
- Google OAuth: browser redirect reached Google Accounts and the Supabase callback/redirect configuration was confirmed
- Live authenticated role-account isolation: blocked by absence of approved teen/adult/guardian/admin test credentials
- Chrome homepage snapshot: passed
- Chrome login snapshot: passed
- Chrome `/app` redirect: passed
- Desktop and 390px mobile viewport rendering: inspected

Live route smoke results:

| Route | Result |
|---|---|
| `/` | 200 |
| `/safety` | 200 |
| `/legal/terms` | 200 |
| `/legal/privacy` | 200 |
| `/login` | 200 |
| `/signup` | 200 |
| `/robots.txt` | 200 |
| `/sitemap.xml` | 200 |
| `/app` | 307 to login with `next=/app` |
| Unknown route | 404 |

## Security and accessibility

- Private app and auth routes use `no-store` cache headers.
- Account-deletion routes use `no-store` and `no-referrer`.
- CSP, HSTS, frame denial, MIME sniffing protection, and permission policy remain configured.
- Error pages no longer expose implementation error messages.
- Auth pages are marked `noindex`.
- Account-deletion remains `noindex`.
- `/app`, `/auth`, account deletion, auth entry points, and login/signup are excluded from public robots crawling.
- SSO preview protection was disabled for project preview deployments.
- Preview and production feedback toolbars were disabled.
- `mort-live` feedback was not injected into the final preview.
- Supabase public URL and publishable key are preview-only environment variables.
- No service-role key or secret value was added to source or preview configuration.
- Supabase production project `jxbnrkasktbhtiujkhay` is `ACTIVE_HEALTHY`.
- Live role isolation requires authorized accounts and backend policy verification.
- Automated keyboard/screen-reader testing requires a running browser test profile. Chrome rendered semantic navigation and form structure successfully.

## SEO verification

- Root canonical metadata: configured
- Open Graph metadata: configured
- Twitter metadata: configured
- Safety canonical metadata: configured
- Public sitemap: configured
- Public robots: configured
- Protected route indexing: disallowed
- Unknown-route 404: configured

## Vercel configuration

- Repository: `mortapp/mort-web`
- Project: `mort-web`
- Team: `mortapphelp-7067s-projects`
- Framework: Next.js
- Node: 24.x
- Root directory: repository root
- Install command: `npm ci`
- Build command: `npm run build`
- Preview SSO: disabled
- Preview feedback: disabled
- Production feedback: disabled
- Source maps protected
- Preview Supabase environment variables: configured
- Production deployment: not created or changed

## Remaining manual owner actions

1. Supply authorized teen, adult, guardian, and moderator/admin test accounts for live cross-account isolation testing.
2. Configure or renew Kane CLI OAuth or browser-test credentials for replayable browser suites.
3. Confirm live email delivery for signup, recovery, and OAuth callbacks.
4. Apply and verify only separately reviewed backend migration/RPC changes outside this repository.
5. Enable real verification or payments only after backend, legal, Stripe, and provider approvals.
6. Owner review and merge of PR #48.
7. Owner-authorized production deployment after PR merge.
