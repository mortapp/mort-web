# MORT Web Implementation Report

**Date:** 2026-12-30  
**Branch:** `cursor/mort-web-complete-1a88`  
**Base:** `main`

This branch does not deploy to production, change domains, or modify `/safety` pages or `legal.mortapp.org`.

## Completed on this pass

- Guardian and teen can unlink an active connection through `unlink_guardian`.
- Guardian dashboard and guardian notifications list only active links, so a revoked link disappears from oversight.
- Adult job management can cancel an open or paused job through `manage_job_v2` action `cancel`.
- Settings page is labeled Account settings, uses user-facing copy, and links to password reset, verification, notifications, and account deletion. Profile edits stay read-only because no profile-update RPC is available.
- Staff reports read `safety_reports`. Staff disputes read `public.disputes`. Both stay view-only.
- Verification page still prefers `list_my_verification_cases_v2` and falls back to `list_my_verification_cases_v1` when v2 is absent.
- Sign out uses the server logout action and returns to login.
- Job category labels are shown as readable names.
- Preview, development, and unset `VERCEL_ENV` refuse the production Supabase project at runtime. Local QA may use a loopback HTTP Supabase URL. Only `VERCEL_ENV=production` may use `https://jxbnrkasktbhtiujkhay.supabase.co`.

## Still limited by the backend

- Teen job discovery is blocked by the production-shaped `jobs_select_visible` policy together with profile RLS. The website does not bypass RLS.
- Staff cannot change report status, resolve disputes, or remove messages without a confirmed staff RPC.
- Support tickets stay closed.
- Profile editing stays unavailable.
- Payments stay disabled. Guardian-owned Stripe Connect is not activated on the website.
- Staff authorization still uses `profiles.role = admin` until `mort_current_staff_roles_v1` is applied and verified.

## Unchanged

- `/safety`, `/app/safety`, `/legal/safety`
- `legal.mortapp.org`
- Production environment variables, domains, and deployments
- Age range 13–17
