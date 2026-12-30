This is website. The website changed dashboard, auth, isolation, and report files on `cursor/mort-web-complete-1a88`.

# Website Changed Files and Commits

## Prior commits already on PR #49

- `6c15265` feat(web): complete marketplace dashboards, auth gates, and public site
- `3e87f72` fix(web): keep preview builds from failing on production Supabase config

## This pass

- `a9758f800a869cfa381ba03ae3b8b8ed1b21b255` fix(web): close dashboard gaps found in local role testing
- `600217f` docs(web): record the dashboard readiness commit

Those commits update:

- `app/app/admin/page.tsx`
- `app/app/adult/actions.ts`
- `app/app/adult/jobs/page.tsx`
- `app/app/guardian/actions.ts`
- `app/app/guardian/page.tsx`
- `app/app/notifications/page.tsx`
- `app/app/profile/page.tsx`
- `app/app/teen/jobs/page.tsx`
- `app/app/verify/page.tsx`
- `app/auth/signout/route.ts`
- `components/app-shell.tsx`
- `components/ui.tsx`
- `lib/supabase/csp-origin.mjs`
- `scripts/csp-origin.test.mjs`
- `WEB_AUDIT.md`
- `WEB_IMPLEMENTATION_REPORT.md`
- `WEB_TEST_RESULTS.md`
- `WEB_RELEASE_BLOCKERS.md`
- `WEBSITE_IMPLEMENTATION_REPORT.md`
- `WEBSITE_CHANGED_FILES_AND_COMMITS.md`
- `WEBSITE_BLOCKER_REGISTER.md`
- `WEBSITE_DEPLOYMENT_CHECKLIST.md`
- `WEBSITE_ROLLBACK_PLAN.md`
- `WEBSITE_ACCEPTANCE_REPORT.md`

No production migration, domain, or environment variable was changed.
