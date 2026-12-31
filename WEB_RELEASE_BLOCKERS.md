# MORT Web Release Blockers

**Date:** 2026-12-31  
**Branch:** `cursor/mort-web-dashboards-qa-bc4e`  
**Pass:** Founder UI consistency and teen school-email policy  
**Implementation commit:** `b4d91b16467047a1f14ff4fe84bb28728441d60c`  
**Decision:** Not ready for production release or merge without owner review.

This branch is a pull request only. It was not merged and was not deployed to production.

## Weighted completion metrics

| Metric | Score | Status |
|---|---|---|
| Engineering implementation completion | 93% | PASS for website surfaces; remaining gaps are live-backend confirmation |
| Engineering verification completion | 80% | Automated checks PASS; live role sessions BLOCKED |
| Cross-system integration completion | 58% | BLOCKED pending QA Supabase and production RPC/RLS confirmation |
| Operational readiness | 50% | BLOCKED pending Preview env, SMTP/OAuth, and owner deploy authorization |
| External launch authorization readiness | 15% | BLOCKED pending counsel, owner, payments, and Terms decisions |

## Engineering completion vs launch authorization

| Area | Engineering completion | Launch authorization readiness |
|---|---|---|
| Public site, auth redirects, role gates | PASS | BLOCKED pending owner review |
| Teen/adult/guardian/staff dashboard journeys | PASS | BLOCKED until live role-account QA |
| Staff report/message/dispute/job/proof/support UI wired to RPCs | PASS | BLOCKED until live RPC/RLS confirmation |
| Payment visibility by role | PASS | BLOCKED; live payments remain disabled |
| Ad-policy enforcement on web | PASS | BLOCKED pending privacy/store review |
| Preview/QA isolation from production and retired Supabase | PASS | BLOCKED until a QA Supabase project is configured |
| Attorney-ready legal register | PASS (`draft_attorney_review`) | BLOCKED pending counsel |
| Production deploy | not performed | BLOCKED |

## Hard blockers

1. **Preview Supabase project is required for authenticated preview QA.**  
   Preview runtime clients refuse `jxbnrkasktbhtiujkhay` and `rakjydmgwwgtdislanbt`. The owner must configure a separate QA Supabase URL and publishable key for Preview.

2. **Authenticated role isolation is not live-tested.**  
   Server layouts, page gates, and proxy checks are in place, but teen/adult/guardian/staff sessions were not exercised against a QA or production database. Signed-in screenshots of `/app/admin`, onboarding, teen, adult, and business dashboards remain blocked on QA credentials.

3. **A minor with a personal email cannot be stored as an adult.**  
   The website blocks teen access and shows the adult-transfer notice. Production onboarding still requires an approved school email for ages 13–17 and rejects an adult role under 18. Completing that transfer in the database needs a backend change.

4. **Staff/support/payment/incident RPC and table availability is not live-confirmed.**  
   The website now calls the documented RPCs and fails closed on error. Production catalog confirmation and staff-role grants still need backend-owner verification. Support tables remain unqueried. Incident and audit views fail closed if those tables are not readable.

5. **Legal conflicts remain unresolved.**  
   `mortapp.org` Terms and `legal.mortapp.org` Terms differ on geography, guardian consent, payments, arbitration, and contact points. `LEGAL_READINESS_REGISTER.md` is `draft_attorney_review` only.

6. **Owner approval is required before production.**  
   Do not merge to `main`, promote a deployment, or change production environment variables or domains without explicit authorization.

## Rollback / deployment notes
- This branch is based on PR #49 (`cursor/mort-web-complete-1a88`) and continues PR #51.
- Rollback is a revert of this PR or a return to `5025e46` / `3e87f72` / `main` as the owner chooses.
- No production deploy, domain change, or environment-variable change was made.
- Preview builds must not be pointed at production or retired Supabase.

## Needs owner decision
- Provide or confirm the QA Supabase project for Preview.
- Confirm staff remain `profiles.role = admin` only, or move to a staff-role RPC.
- Confirm whether live payment processing and Connect onboarding stay disabled.
- Designate the controlling Terms package between `mortapp.org` and `legal.mortapp.org`.

## Not changed, still required for launch confidence
- Production Auth redirect allowlist and SMTP delivery
- Live Google OAuth
- `/safety` pages and `legal.mortapp.org` were left untouched
- Development dependency advisories, including `cross-spawn`
