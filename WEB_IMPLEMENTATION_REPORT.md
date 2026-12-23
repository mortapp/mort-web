# MORT Web Implementation Report

**Date:** 2026-12-23  
**Branch:** `cursor/mort-web-dashboards-qa-bc4e`  
**Base:** `cursor/mort-web-complete-1a88` (PR #49)  
**Implementation commit:** `041c2f5dd188c010592936ba03b40e553280c814`  
**Prior PR #49 commits preserved:** `6c15265`, `3e87f72`

This change builds on PR #49. It does not replace the marketplace backend, does not modify `/safety` pages or `legal.mortapp.org`, and does not deploy to production.

## Staff dashboards
- Report status updates call `admin_update_report_status` with UUID, allowed statuses (`reviewing`, `resolved`, `dismissed`), and a 10–500 character reason. Failures redirect with the backend error.
- Message moderation loads `list_message_moderation_queue` and records `mort_moderate_message` decisions: `approved`, `blocked`, `removed`.
- Payment disputes load from `payment_disputes` when readable and record `review_payment_dispute` decisions. Disputed applications remain visible as marketplace records.
- Support uses RPCs (`list_my_support_tickets`, `create_support_conversation`, `get_my_support_ticket_thread`, `post_support_ticket_message`, `support_staff_list_queue`, `support_staff_change_status`, `support_staff_post_reply`). Direct `support_tickets` / `support_ticket_messages` queries remain forbidden. Missing RPCs fail closed to email/Safety Center.

## Payments
- Teen, adult, guardian, and staff payment pages show role-specific visibility plus `get_my_stripe_payout_status` and `get_stripe_runtime_status`.
- Guardian payment authorization lives at `/app/guardian/payments`, separate from Guardian Mode pause/oversight.
- Live charges, transfers, and payouts remain disabled. Preference writes stay fail-closed.

## Advertising and teen privacy
- Web ad policy: no dashboard home banner ads for teens or adults; teens never receive rewarded-ad requests; guardians cannot control teen reward ads; adult personalized ads remain available with opt-out on Profile.
- The website still does not load an ad SDK.

## Environment isolation and headers
- Production still requires `https://jxbnrkasktbhtiujkhay.supabase.co`.
- Preview and development still refuse that production project.
- The retired project `rakjydmgwwgtdislanbt` is refused in every environment.
- Existing CSP, frame, referrer, and permission headers remain in place.

## Design
- Dark theme keeps near-black background and charcoal surfaces.
- Accent restored to `#00FF88` for links, focus, and the homepage mark.

## Legal
- Added `LEGAL_READINESS_REGISTER.md` marked `draft_attorney_review`.
- No legal entity, address, registration number, or counsel approval was invented.

## Intentionally unchanged
- `/safety`, `/app/safety`, `/legal/safety`
- `legal.mortapp.org`
- Production environment variables, domains, and deployments
