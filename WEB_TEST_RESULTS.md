# MORT Web Test Results

**Date:** 2026-12-30  
**Branch:** `cursor/mort-web-complete-1a88`  
**Commit under test before this report:** working tree on top of `3e87f72`

No production credentials or production data were used. Local QA used a schema-only dump and synthetic users.

## Automated checks

### `npm run test:production-config`
**Result:** PASS  
72 tests, 0 failures, 0 skipped.

### `npm run typecheck`
**Result:** PASS  
`tsc --noEmit` exited 0.

### `npm run lint`
**Result:** PASS with 2 existing warnings
- `@next/next/no-page-custom-font` in `app/layout.tsx`
- `@next/next/no-img-element` in `components/verification-uploader.tsx`

### `npm run build`
**Result:** PASS  
Command environment used the production Supabase URL and a publishable placeholder key, with `VERCEL_ENV` unset. Prebuild ran `test:production-config` and `verify:legal`. Next.js 16.4.5 completed the production build.

## Local authenticated stack

`supabase start` was attempted from a read-only clone of `mortapp/Mort` `main`.

- Without Docker socket permission, the CLI exited because it could not inspect containers.
- With Docker access, image pull/extract was still running after several minutes, and host port 54322 was already used by the manual QA database.

A local stack was built without production data:

- Supabase Postgres image, schema-only dump `production-baseline-2026-11-12.sql`
- Auth trigger file `auth-triggers-2026-11-16.sql`
- Local GoTrue and PostgREST
- Synthetic teen, second teen, adult, guardian, and staff users

## Browser and session results

Signed-out `/app`, `/app/teen/jobs`, `/app/adult`, `/app/guardian`, and `/app/admin` redirected to `/login`.

| Role | Result |
| --- | --- |
| Teen | Dashboard, applications, active jobs, earnings, notifications, messages, settings, and verification loaded. Cross-role URLs returned to the teen home. Open job `QA yard cleanup` was not visible. |
| Adult | Home, posted jobs, applicants, assignments, reviews, messages, and settings loaded. The QA job was visible with Pause and Cancel job. Teen URLs returned to the adult home. |
| Guardian | Connected teen TeenQA was listed. TeenTwo was not listed. Adult and admin URLs returned to the guardian home. |
| Staff | Dashboard loaded. Reports showed no safety reports. Disputes showed no disputes. Users listed the synthetic accounts. |
| Sign out | Teen sign out reached `/login?message=Signed out`. Back did not restore the dashboard. |
| Session deletion | After local auth sessions were deleted, `/app/admin` redirected to login. |
| Revoked guardian link | After the link was revoked, the guardian page showed “No teens connected” and did not list TeenQA. |
| Unlink RPC | `unlink_guardian` returned `ok: true` and set the local link to `revoked`. |

## Defects fixed during this pass

- Verification page failed closed because `list_my_verification_cases_v2` is absent from the production baseline dump.
- Staff disputes queried application status `disputed`, which is not a valid enum value.
- Staff reports queried `reports` instead of `safety_reports`.
- Sign out could leave the signed-in dashboard on screen.
- Revoked guardian links still appeared on the guardian dashboard.
- Category tiles showed raw values such as `Yard_work`.

## Still failing

Teen job discovery and job detail do not show an open approved job. Direct local REST as the teen returned no job rows. The adult and staff sessions can see the same job.
