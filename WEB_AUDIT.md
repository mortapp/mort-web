# MORT Web Audit

**Date:** 2026-12-23  
**Repository:** `mortapp/mort-web`  
**Branch audited:** `main` at `9ecc324`  
**Live site:** https://mortapp.org  
**Scope:** Public website, authentication, teen/adult/guardian/staff dashboards, environment isolation, copy, SEO, accessibility, and deployment configuration. `/safety` pages and `legal.mortapp.org` were inspected only and not modified.

## What exists today

The repository is a Next.js 16 App Router site already in production. It is not an empty marketing shell.

### Public website
- Production homepage at `https://mortapp.org` renders the marketing experience: teen/adult chooser, how it works, categories, safety, privacy, posting demo, and calls to action.
- `www.mortapp.org` returns 308 to `https://mortapp.org/`.
- Auth pages exist: `/login`, `/signup`, `/reset-password`, `/update-password`.
- Legal pages exist under `/legal/*`. Public `/safety` exists and was left unchanged.
- Account deletion page exists at `/account-deletion`.
- Security headers and CSP are present. Production CSP `connect-src` is the approved Supabase project `jxbnrkasktbhtiujkhay`.

### Authentication
- Supabase SSR clients for browser, server, and proxy session refresh.
- Callback routes: `/auth/callback`, `/auth/confirm`, `/auth/signout`.
- Google signup DOB is kept out of the callback query string.
- `safeNext` in `lib/site-url.mjs` rejects open redirects.
- Unauthenticated `/app` already redirected to login on production.

### Dashboards
Existing authenticated surfaces:
- Teen: jobs, job detail, saved jobs, applications, active jobs, earnings.
- Adult: overview, post job, my jobs, applicants, job detail.
- Guardian: connected teens, applications, safety pings, pause/resume.
- Staff/admin: verifications, reports (read-only), proof review, users/activation requests, support unavailable notice.
- Shared: messages, profile, verification, payments (read-only), support fallback, reports.

Role layouts already call `requireRole` for teen, adult, guardian, and admin. Server actions for marketplace writes use RPCs.

### Tests and CI
- Contract tests run in `npm run test:production-config`.
- GitHub workflow `onboarding-validation.yml` runs tests, typecheck, a subset of lint, and build.
- Legal publication hash verification runs in prebuild.

## Gaps found

### Authorization
- Teen job discovery, job detail, and saved-job pages used `requireUser()` instead of `requireRole(['teen'])`. Layout protection existed, but page-level checks were weaker than the rest of the teen area.
- Proxy refreshed the session but did not reject unauthenticated `/app` requests or cross-role dashboard URLs.
- Guardian layout allowed only `guardian`, while the guardian page and pause action also allowed `admin`.

### Environment isolation
- Production correctly pins Supabase to `jxbnrkasktbhtiujkhay`.
- Preview CSP accepted any valid Supabase URL, including the production project.
- Missing preview URL previously fell back to the production origin.
- `.env.local.example` pointed local setup at the production project.
- Vercel dashboard environment scopes could not be inspected from this workspace. Production and `mort-web.vercel.app` both currently advertise the production Supabase origin in CSP.

### Dashboard completeness
- `/app` was a generic hub rather than a teen overview, and adult/guardian users were not sent to their role homes.
- No dedicated notifications page.
- Adult assignments and reviews were missing as first-class pages.
- Staff dashboard lacked dispute and flagged-message views.
- Support tickets remain unavailable because production has no support schema.

### Copy and product claims
- Metadata and auth copy used “teen-safe” and implied guardians/moderation “keep it safe.”
- Marketing claimed start/finish PINs and AI-style job suggestions that are not confirmed as generally available web features.
- Adult dashboard copy said “teen-safe job listing” and “hire verified teens.”
- Sample homepage posters were labeled “Verified.”

### Design, SEO, accessibility, performance
- Default theme was light; the requested foundation is near-black with subtle blue and silver.
- No `robots.txt` or sitemap on production (`/robots.txt` returned 404).
- Login/signup inherited the homepage title.
- Signup journey styles lived in an unused root `globals.css`, so the auth rail rendered as a plain list.
- Mobile homepage overflowed, hid section navigation, and clipped header actions.
- Light theme leaked leftover hero overlays.

### Out of scope / unchanged
- `/safety`, `/app/safety`, `/legal/safety`, and `legal.mortapp.org` were not modified.
- No production deploy, domain change, or environment-variable change was made.

## Could not verify
- Vercel project environment variable values and Preview vs Production scopes.
- Live authenticated teen/adult/guardian/staff sessions.
- Production RLS/RPC behavior with real role accounts.
- Whether a separate QA Supabase project already exists.
- Email delivery, OAuth consent screens, and password-reset mail.
- Current Vercel preview URL for this branch before the pull request is opened.
