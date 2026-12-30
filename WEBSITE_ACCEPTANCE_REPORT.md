This is website. The website is a release candidate only after the owner confirms the production teen job-feed function and the mort-web deploy path.

# Website Acceptance Report

**Date:** 2026-12-30  
**Branch:** `cursor/mort-web-complete-1a88`

## Requirement status

| Requirement | Status |
| --- | --- |
| Public marketing homepage | IMPLEMENTED BUT UNVERIFIED |
| `/safety` page source and shared theme tokens match `main` | VERIFIED COMPLETE |
| Signed-out `/app` and `/app/onboarding` redirect to login | VERIFIED COMPLETE |
| Teen discovery via `list_open_jobs_page` on the local QA database after the proposal patch | VERIFIED COMPLETE |
| Teen discovery against the unpatched 2026-11-12 dump function | INCOMPLETE |
| Teen applications, active work, earnings reads via `get_my_job_applications` | VERIFIED COMPLETE |
| Adult job post, staff job approval, teen apply, adult accept | VERIFIED COMPLETE |
| Job message send | VERIFIED COMPLETE |
| Recipient sees a pending message before moderation approval | INCOMPLETE |
| Job completion | INCOMPLETE |
| Guardian pause, resume, and unlink | VERIFIED COMPLETE |
| Staff verification queue loads | VERIFIED COMPLETE |
| Staff verification decision on a submitted case | IMPLEMENTED BUT UNVERIFIED |
| Cross-user application and message isolation | VERIFIED COMPLETE |
| Production browser Supabase detection via `NEXT_PUBLIC_VERCEL_ENV` | VERIFIED COMPLETE |
| Hosted `mort-web` preview for this branch | BLOCKED BY EXTERNAL APPROVAL |
| Payments | NOT APPLICABLE |
| Production deploy | BLOCKED BY EXTERNAL APPROVAL |

## Readiness

- Engineering readiness: not ready to merge until production `list_open_jobs_page` is confirmed to return jobs. The 2026-11-12 dump body fails with SQLSTATE 54023.
- Legal readiness: not signed off. `/safety` and `legal.mortapp.org` were kept on the production shared layout and theme.
- Payment readiness: payments stay off.
- Operational readiness: `mort-web` has published no GitHub deployment since 2026-12-14. `mort-site` and `mort-legal` still deploy.
- Overall launch readiness: not ready.

## Production statement

Merging PR #49 is not yet a safe production release. The branch is an improvement over current production only if the live teen feed function works, because current production job discovery reads `jobs` directly and teen profile RLS hides those rows.
