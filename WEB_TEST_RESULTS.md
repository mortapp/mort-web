This is website. The website re-ran local checks and synthetic role journeys for this release candidate.

# MORT Web Test Results

**Date:** 2026-12-30

- `VERCEL_ENV=production npm run test:production-config`: 74 passed, 0 failed, 0 skipped
- `npm run typecheck`: passed
- `npm run lint`: passed with 2 existing warnings
- `VERCEL_ENV=production npm run build`: passed

Local journey evidence:

- Adult published a job. Staff approval opened it. Teen saw it through the repaired local feed.
- Teen applied after a local age-verification row was present. Adult accepted. Assignment and conversation were created.
- Teen sent a message. The recipient reader returned no items while the message stayed `pending`.
- Completion returned `job_not_awaiting_confirmation`.
- Guardian pause, resume, and unlink succeeded.
- Teen2 saw no applications and no messages from the other teen's job.
- Browser checks: `/safety` title and light theme, teen jobs, teen applications, adult applications, signed-out onboarding redirect.
