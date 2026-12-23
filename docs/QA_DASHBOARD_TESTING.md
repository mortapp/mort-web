# Authenticated dashboard QA

This document prepares signed-in checks for the teen, adult, guardian, and staff dashboards. It does not authorize production testing with real user data.

## Environment rules

- Production (`VERCEL_ENV=production`) must use Supabase project `jxbnrkasktbhtiujkhay`.
- Preview and local QA must use a separate non-production project.
- Runtime clients refuse the production project when `VERCEL_ENV` is `preview` or `development`.
- Do not copy production publishable keys into Preview.

Copy `.env.qa.example` to `.env.qa.local` and fill owner-provided QA values.

## Required owner inputs

Authenticated dashboard testing cannot run until the owner provides:

1. Confirmation of the QA Supabase project ref used by Vercel Preview.
2. The QA publishable key for that project.
3. Four QA accounts on that project: teen, adult, guardian, and staff/admin.
4. Confirmation that the staff account has an active `private.user_roles` admin grant, because web staff routes call `mort_current_staff_roles_v1`.

A previous review reported that mort-web Preview variables already point at QA project `ckcxakhxqlkhppsxxjhv`. That claim was not re-verified from this workspace because Vercel environment values were not readable here.

## Commands

```bash
# Contract tests, including preview isolation and safety_reports reads
npm run test:production-config

# Signed-out preview routes
PREVIEW_URL=https://your-preview-host npm run test:preview-routes

# Signed-in role dashboards; exits 2 if credentials or QA URL are missing
set -a && source .env.qa.local && set +a
PREVIEW_URL=https://your-preview-host npm run test:qa-dashboards
```

## Role journeys to exercise

| Role | Home | Must load | Must not load |
|---|---|---|---|
| Teen | `/app` | jobs, applications, messages, notifications, safety report form | `/app/adult`, `/app/guardian`, `/app/admin` |
| Adult | `/app/adult` | jobs, applicants, assignments, reviews fail-closed if unreadable | `/app/teen/jobs`, `/app/admin` |
| Guardian | `/app/guardian` | active fully consented links only | `/app/admin`, unrelated teen records |
| Staff | `/app/admin` | verification queue, `safety_reports` queue, users | marketplace teen discovery as a teen |

Staff report status changes stay disabled unless `MORT_ADMIN_REPORT_REVIEW_ENABLED=true` after the matching database RPC is independently verified.

## What this script does not prove

- Production RLS with live catalog access
- Stripe sandbox funding
- Support ticket workflows
- Legal terms reconciliation between `mortapp.org` and `legal.mortapp.org`
