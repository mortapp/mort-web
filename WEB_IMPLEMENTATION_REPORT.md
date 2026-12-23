# MORT Web Implementation Report

**Date:** 2026-12-23  
**Branch:** `cursor/mort-web-complete-1a88`  
**Base:** `main`

This change builds on the existing production website. It does not replace the marketplace backend, does not modify `/safety` pages, and does not deploy to production.

## Public website
- Default theme is now dark, with light remaining available through the existing toggle.
- Theme tokens keep a near-black foundation and add a restrained blue accent beside silver text.
- Marketing copy now describes MORT as a local marketplace for eligible teens 13–17, adults/businesses, and guardians.
- Unsupported safety guarantees, PIN claims, fake “Verified” sample posters, and employment/payroll implications were removed or qualified.
- A guardians section and guardian signup CTA were added.
- Mobile homepage overflow, missing section navigation, clipped header actions, and leftover light-theme hero overlays were fixed.
- SEO: metadata base, Open Graph, `robots.txt`, and `sitemap.xml`. Login and signup are `noindex`.
- Skip link and page-level `main` landmarks were added.

## Authentication and authorization
- Proxy now redirects unauthenticated `/app` traffic to login and enforces role gates for teen, adult, guardian, admin, and challenges paths.
- Teen job, job-detail, saved-job, and challenges pages now call `requireRole`.
- Guardian layout now allows `guardian` and `admin`, matching the page and pause action.
- `/app` sends adults, guardians, and admins to their role homes and shows a teen overview for teens.
- `lib/site-url.ts` now reuses the stricter `safeNext` implementation.
- Auth callback routes were preserved.

## Dashboards
- Teen overview: jobs, applications, active work, earnings, messages, notifications, settings.
- Notifications page: recent in-app activity from applications, messages, and authorized guardian safety pings. Copy states that web push/SMS/email alerts are not sent.
- Adult assignments and reviews pages. Reviews fail closed if the backend table is unavailable.
- Staff dashboard adds Disputes and Moderation tabs using existing application and message records. Status changes remain unavailable where no staff RPC exists.
- Support remains fail-closed with email/Safety Center guidance.

## Environment isolation
- Production still requires `https://jxbnrkasktbhtiujkhay.supabase.co`.
- Preview and development now reject that production project.
- Preview no longer falls back to the production origin when the URL is missing.
- Server, browser, proxy, and password-guard configuration all use the same origin check.
- `.env.local.example` now documents QA/local placeholders instead of the production project URL.

## Tests
- Added route-access, preview-isolation, and public-copy contract tests.
- Fixed a pre-existing lint error in the date-of-birth age input.

## Intentionally unchanged
- `/safety`, `/app/safety`, `/legal/safety`
- `legal.mortapp.org`
- Production environment variables, domains, and deployments
- Support-ticket schema and payment processing
