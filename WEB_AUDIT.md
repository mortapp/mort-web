This is website. The website rechecked production isolation, teen discovery, and protected pages before calling this branch a release candidate.

# MORT Web Audit

**Date:** 2026-12-30  
**Branch:** `cursor/mort-web-complete-1a88`

## Vercel

`mort-web` exists. `main` commit `9ecc324` has a successful `Vercel – mort-web` status. The last `Preview – mort-web` GitHub deployment is 2026-12-14 on the integration branch. After 2026-12-15, this repository's later commits, including unrelated branches and PR #49, received `mort-site` and `mort-legal` deployments only. This branch has no `vercel.json`. The repository does not contain an ignore-build rule for `mort-web`. The stop is outside the branch diff; the project setting itself was not readable here.

## Protected pages

`app/safety/page.tsx`, `app/legal/*`, and `app/app/safety` are unchanged from `main`. Shared theme tokens were restored to `main`. Root metadata and default light theme were restored so `/safety` keeps the production title. Local `/safety` rendered the production title and light theme.

## Discovery

Direct `jobs` reads stay hidden from teens by profile RLS. Flutter uses `list_open_jobs_page`. The 2026-11-12 dump body of that function fails locally with SQLSTATE 54023. That is a dump/function defect, not a missing local seed. A local-only proposal made the feed return the QA job.
