# MORT Web Release Blockers

**Date:** 2026-12-23  
**Decision:** Not ready for production release or merge without owner review.

This branch is a pull request only. It was not merged and was not deployed to production.

## Hard blockers

1. **Preview Supabase project is required for authenticated preview QA.**  
   Preview runtime clients refuse the production project `jxbnrkasktbhtiujkhay`. Preview builds can still complete, but dashboards and auth will not talk to production data. The owner must configure a separate QA Supabase URL and publishable key for Preview before signed-in preview testing. Those values were not available here.

2. **Authenticated role isolation is not live-tested.**  
   Server layouts, page gates, and proxy checks are in place, but teen/adult/guardian/staff sessions, cross-user IDs, and revoked guardian links were not exercised against production RLS.

3. **Support, report actions, disputes, and message moderation remain incomplete on the backend.**  
   Staff can view reports, disputed applications, and flagged messages when RLS allows it. There is still no confirmed staff RPC for report status, dispute resolution, or message removal. Support tickets remain unavailable.

4. **Reviews and some assignment fields depend on production schema.**  
   The reviews page fails closed if `reviews` is missing or unreadable. Assignment listing depends on `job_assignments` being selectable by the poster. Backend confirmation is required.

5. **Owner approval is required before production.**  
   Do not merge to `main`, promote a deployment, or change production environment variables or domains without explicit authorization.

## Needs owner decision

- Provide or confirm the QA Supabase project for Preview.
- Confirm whether staff should remain `profiles.role = admin` only, or move to the staff-role RPC discussed in open PR #48.
- Confirm whether adult reviews are a launched feature or should stay hidden until the reviews table/RPC is approved.
- Confirm marketing claims about address privacy and check-ins against the currently enabled production features and states.
- Decide whether open draft PR #48 should land before or after this website branch.

## Not changed, still required for launch confidence

- Production Auth redirect allowlist and SMTP delivery
- Live Google OAuth
- Payment processing remains disabled; MORT does not process payroll
- `/safety` pages and `legal.mortapp.org` were left untouched and still need their own owners
- Development dependency advisories, including `cross-spawn`

## Safe to review now

- Public copy, theme, SEO, and mobile layout on a preview **after** QA Supabase is configured
- Signed-out auth redirects
- Local build, typecheck, lint, and contract tests
