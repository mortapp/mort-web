# MORT Web Release Blockers

**Date:** 2026-12-30  
**Decision:** Not ready for production release or merge without owner review.

This branch is a pull request only. It was not merged and was not deployed to production.

## Hard blockers

1. **Teen job visibility is blocked by backend RLS.**  
   In the 2026-11-12 production schema, a teen can select an open approved job only if the teen can read the poster profile. Teens can read only their own profile. Local QA confirmed teens cannot see an open job that adults and staff can see. Backend owners need a security-definer visibility helper or a limited poster projection. The website must not bypass RLS.

2. **Preview is not the root website app.**  
   GitHub checks publish Vercel projects `mort-site` and `mort-legal`. `mort-site` root directory is `mort-website-nextjs/mort-site`. No `mort-web` preview of the root app was published. Owner must connect the root app to a Vercel project and set Preview env vars.

3. **QA Supabase project is required for hosted preview sign-in.**  
   Preview runtime refuses production project `jxbnrkasktbhtiujkhay`. Required Preview/Development variable names: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`.

4. **Staff actions are incomplete.**  
   Reports and disputes are view-only. No confirmed staff RPC is wired for report status, dispute resolution, or message removal. Support tickets stay closed.

5. **Owner approval is required before production.**  
   Do not merge, promote, or change production environment variables or domains without explicit authorization.

## Needs owner decision

- Whether staff authorization should stay on `profiles.role = admin` or move to `mort_current_staff_roles_v1` after that RPC is applied.
- Whether draft PR #48 should land before or after this branch.
- Whether guardian-owned Stripe Connect should appear on the website after legal and provider approval. It is not enabled here.
- Production Auth redirect allowlist, SMTP, and Google OAuth.

## Not changed

- `/safety` pages and `legal.mortapp.org`
- Payment activation
- Age range 13–17
