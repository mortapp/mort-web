# MORT Web Release Blockers

**Date:** 2026-12-23  
**Branch:** `cursor/mort-web-dashboards-qa-bc4e`  
**Implementation commit:** `041c2f5dd188c010592936ba03b40e553280c814`  
**Decision:** Not ready for production release or merge without owner review.

This branch is a pull request only. It was not merged and was not deployed to production.

## Engineering completion vs launch authorization

| Area | Engineering completion | Launch authorization readiness |
|---|---|---|
| Public site, auth redirects, role gates | PASS | BLOCKED pending owner review |
| Staff report/message/dispute/support UI wired to RPCs | PASS | BLOCKED until live RPC/RLS confirmation |
| Payment visibility by role | PASS | BLOCKED; live payments remain disabled |
| Ad-policy enforcement on web | PASS | BLOCKED pending privacy/store review |
| Preview/QA isolation from production and retired Supabase | PASS | BLOCKED until a QA Supabase project is configured |
| Attorney-ready legal register | PASS (`draft_attorney_review`) | BLOCKED pending counsel |
| Production deploy | not performed | BLOCKED |

## Hard blockers

1. **Preview Supabase project is required for authenticated preview QA.**  
   Preview runtime clients refuse `jxbnrkasktbhtiujkhay` and `rakjydmgwwgtdislanbt`. The owner must configure a separate QA Supabase URL and publishable key for Preview.

2. **Authenticated role isolation is not live-tested.**  
   Server layouts, page gates, and proxy checks are in place, but teen/adult/guardian/staff sessions were not exercised against a QA or production database.

3. **Staff/support/payment RPC availability is not live-confirmed.**  
   The website now calls the documented RPCs and fails closed on error. Production catalog confirmation and staff-role grants still need backend-owner verification. Support tables remain unqueried.

4. **Legal conflicts remain unresolved.**  
   `mortapp.org` Terms and `legal.mortapp.org` Terms differ on geography, guardian consent, payments, arbitration, and contact points. `LEGAL_READINESS_REGISTER.md` is `draft_attorney_review` only.

5. **Owner approval is required before production.**  
   Do not merge to `main`, promote a deployment, or change production environment variables or domains without explicit authorization.

## Rollback / deployment notes
- This branch is based on PR #49 (`cursor/mort-web-complete-1a88`).
- Rollback is a revert of this PR or a return to `3e87f72` / `main` as the owner chooses.
- No production deploy, domain change, or environment-variable change was made.
- Preview builds must not be pointed at production or retired Supabase.

## Needs owner decision
- Provide or confirm the QA Supabase project for Preview.
- Confirm staff remain `profiles.role = admin` only, or move to a staff-role RPC.
- Confirm whether live payment processing stays disabled.
- Designate the controlling Terms package between `mortapp.org` and `legal.mortapp.org`.

## Not changed, still required for launch confidence
- Production Auth redirect allowlist and SMTP delivery
- Live Google OAuth
- `/safety` pages and `legal.mortapp.org` were left untouched
- Development dependency advisories, including `cross-spawn`
