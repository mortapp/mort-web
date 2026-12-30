This is website. The website switched teen discovery and application lists to sanctioned RPCs, restored the production shared layout for `/safety` and `/legal`, and made production browser auth detection explicit.

# Website Implementation Report

**Date:** 2026-12-30  
**Branch:** `cursor/mort-web-complete-1a88`

## Changes

- Teen job lists and details use `list_open_jobs_page`, the same feed Flutter uses.
- Application lists use `get_my_job_applications`, because the production-shaped schema grants no direct `job_applications` select.
- Staff can approve or reject jobs awaiting review with `mort_review_job`.
- Verification falls back to `list_my_verification_cases_v1` only when v2 is missing.
- `next.config.ts` copies `VERCEL_ENV` to `NEXT_PUBLIC_VERCEL_ENV` so the browser client can recognize production.
- Shared `app/layout.tsx` and `app/mort-2-theme.css` were restored to production defaults so `/safety` and `/legal` keep the production first paint and metadata.
- A non-destructive proposal, `supabase/proposals/20261230_fix_list_open_jobs_page_jsonb_arity.sql`, repairs the dump function that exceeds PostgreSQL's 100-argument limit. It was applied only to the local QA database.

## Not applied to production

No migration, deploy, or environment change was made.
