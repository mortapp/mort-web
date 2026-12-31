# MORT Web Implementation Report

**Date:** 2026-12-31  
**Branch:** `cursor/mort-web-dashboards-qa-bc4e`  
**Base:** `cursor/mort-web-complete-1a88` (PR #49)  
**Pass:** Founder UI consistency and teen school-email policy  
**Prior implementation commits preserved:** `fbe3508`, `512f8a9`, `e39da67`, `6c15265`

This change builds on PR #49 and the first PR #51 dashboard pass. It does not replace the marketplace backend, does not modify `/safety` pages or `legal.mortapp.org`, and does not deploy to production.

## Weighted completion metrics

These figures separate engineering work from launch authorization. They are not a claim that MORT is approved to launch.

| Metric | Weight | Score | Rationale |
|---|---|---|---|
| Engineering implementation completion | 100 | **93%** | Public site, four role dashboards, staff actions, payment visibility, ad policy, and isolation are implemented. Remaining engineering gaps are live-backend confirmation of incident/audit table names, review-write workflow, and Connect onboarding while payments stay disabled. |
| Engineering verification completion | 100 | **80%** | Automated unit, contract, typecheck, lint, build, route, and public browser checks passed. Authenticated teen/adult/guardian/staff sessions were not exercised. |
| Cross-system integration completion | 100 | **58%** | Website RPC call sites are wired and fail closed. Production catalog grants, RLS with cross-user IDs, Stripe runtime, and a QA Supabase project remain unconfirmed. |
| Operational readiness | 100 | **50%** | CSP, headers, preview isolation, reports, and rollback notes are in place. Preview env vars, SMTP/OAuth, monitoring, and production deploy were not performed. |
| External launch authorization readiness | 100 | **15%** | Counsel review, owner approval, QA credentials, payment/tax review, and Terms conflict resolution are still required. |

## Pass 2 dashboard and public-site work
- Teen search now sanitizes query text and keeps category filters when searching.
- Teen reviews page added at `/app/teen/reviews`. Applications, saved jobs, active jobs, and earnings show load errors instead of empty success.
- Adult job detail has a back path, proof approve/reject via `review_application_proof`, and completion via `complete_job_after_proof`.
- Guardian Mode wires consent (`mort_set_guardian_consent`) and unlink (`unlink_guardian`). Payment authorization stays on `/app/guardian/payments` and does not start live Connect onboarding.
- In-app Safety Center is available to every signed-in role. Teen SOS/check-in tools stay teen-only. Public `/safety` was not modified.
- Staff dashboard adds job review (`mort_review_job`), proof review, account restore-to-active (`admin_set_account_status_v2` with `p_status: active` only), incident visibility, and audit-log visibility. Missing tables fail closed.
- Sitemap includes `/safety`. Password recovery pages are noindex. 404 and app error pages keep a recovery path.
- Challenge progress uses recorded application/job counts where the backend returns them. Five-star progress stays at zero until a review record exists.

## Staff dashboards
- Report status updates call `admin_update_report_status` with UUID, allowed statuses (`reviewing`, `resolved`, `dismissed`), and a 10–500 character reason.
- Message moderation loads `list_message_moderation_queue` and records `mort_moderate_message` decisions: `approved`, `blocked`, `removed`.
- Payment disputes load from `payment_disputes` when readable and record `review_payment_dispute` decisions.
- Support uses RPCs only. Direct `support_tickets` / `support_ticket_messages` queries remain forbidden.

## Payments
- Teen, adult, guardian, and staff payment pages show role-specific visibility plus `get_my_stripe_payout_status` and `get_stripe_runtime_status`.
- Guardian payment authorization lives at `/app/guardian/payments`, separate from Guardian Mode pause/oversight.
- Live charges, transfers, payouts, and Connect onboarding remain disabled.

## Advertising and teen privacy
- No dashboard home banner ads for teens or adults.
- Teens never receive rewarded-ad requests.
- Guardians cannot control teen reward ads.
- Adult personalized ads remain available with opt-out on Profile.
- The website still does not load an ad SDK.

## Environment isolation and headers
- Production still requires `https://jxbnrkasktbhtiujkhay.supabase.co`.
- Preview and development still refuse that production project.
- The retired project `rakjydmgwwgtdislanbt` is refused in every environment.
- Existing CSP, frame, referrer, and permission headers remain in place.

## Design
- Dark theme keeps near-black `#0B0C0E` background and charcoal surfaces.
- Accent remains `#00FF88` for primary buttons, focus rings, and selected labels on the dark theme.
- Admin, onboarding, auth, teen, adult, and business surfaces use the near-black `#0B0C0E` canvas and charcoal elevated panels.
- `/app/business` and `/app/business/*` redirect adult and admin accounts to the matching adult marketplace tools.

## Teen school-email policy
- `lib/school-email.mjs` classifies school emails (`.edu`, `.k12.*.us`, `.ac.*`, configured domains) and personal/consumer domains.
- A personal email cannot open teen onboarding or `/app/teen/*`. The website rewrites the destination to adult onboarding or the adult dashboard and shows: "Teen accounts require a school email. Because you signed in with a personal email, you've been automatically switched to an Adult account. If you're a teen, sign out and log in with your school email."
- Production `save_my_onboarding_account_v2` still derives teen vs adult from date of birth and rejects a 13–17 account whose email is not an approved school domain. The website does not submit a teen save for a personal email under 18.

## Legal
- `LEGAL_READINESS_REGISTER.md` remains `draft_attorney_review`.
- No legal entity, address, registration number, or counsel approval was invented.

## Intentionally unchanged
- Public `/safety` and `/legal/safety`
- `legal.mortapp.org`
- Production environment variables, domains, and deployments
