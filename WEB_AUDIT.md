# MORT Web Audit

**Date:** 2026-12-30  
**Repository:** `mortapp/mort-web`  
**Branch:** `cursor/mort-web-complete-1a88`  
**Pull request:** https://github.com/mortapp/mort-web/pull/49  
**Scope:** Public website and teen, adult, guardian, and staff dashboards. `/safety` pages and `legal.mortapp.org` were not modified.

## Cross-repo review

Read only. None of these pull requests were modified.

| Source | What it means for the website |
| --- | --- |
| mort-web PR #49 | Current website branch. Public site, role gates, and dashboard pages are on this branch. |
| mort-web draft PR #48 | Adds staff authorization through `mort_current_staff_roles_v1`, fail-closed support, sandbox Stripe UI, account deletion, and safety-report review behind `MORT_ADMIN_REPORT_REVIEW_ENABLED`. That staff RPC is source-only in Mort PR #148 and is not confirmed applied to production. |
| Mort PR #148 | Guardian Mode stays optional, teen-controlled, and unlinkable. Guardian-owned Stripe Connect is source-only. Production Stripe mode was reported disabled. Support tables are absent from the live catalog. `unlink_guardian(p_link_id)` exists in the production baseline. |
| Mort PR #149 | Ops branch targeting the #148 head. Support schema port, signup fix, Stripe adversarial tests. Live Stripe stays off. Not merged. |
| Mort PR #150 | Security and teen-safety audit. Open items include guardian pause schema split, missing `is_eligible_guardian_of`, staff 18+ gate, and mort-web column grants. |
| Mort PR #151 | Flutter client. Notes missing staff RPCs/tables and payment history. Web should not invent those RPCs. |
| Mort PR #152 | Backend stabilization. Generic migration replay, staff-role binding for `is_admin()`, pending production migration. Production catalog was not re-read in that environment. |

## Contradictions

- PR #48 authorizes staff from `mort_current_staff_roles_v1`. This website branch still gates staff pages with `profiles.role = admin`, because that RPC is not confirmed on production. Switching now would lock staff out if the RPC is absent.
- PR #48 and Flutter PR #151 treat `safety_reports` as the report table. The previous website staff page queried `reports`. The 2026-11-12 production schema dump has `safety_reports` and no `reports` table.
- Application status enum in that dump is `submitted`, `withdrawn`, `shortlisted`, `accepted`, `rejected`, `cancelled`. It has no `disputed` value. Disputes live in `public.disputes`.
- `jobs_select_visible` lets a teen read an open approved job only when the teen can also read the poster profile. `profiles_select_self_or_staff` lets a teen read only their own profile. Local QA reproduced that teens cannot see an open job that the adult and staff accounts can see.
- Production baseline exposes `list_my_verification_cases_v1`. The website previously called only `list_my_verification_cases_v2`, which is absent from that dump.
- Vercel previews for this repository are attached to projects `mort-site` and `mort-legal`. `mort-site` builds `mort-website-nextjs/mort-site`, a separate smaller site, not the root Next.js app. No `mort-web` preview is published.

## Dashboard coverage against the current backend

Teen: overview, discovery, applications, active assignments, earnings, notifications, messaging, and settings pages exist. Discovery cannot show open jobs while the production-shaped job visibility policy cannot read the poster profile.

Adult: overview, job creation, job management, applications, assignments, reviews, messaging, and settings exist. Pause, resume, and cancel use `manage_job_v2`.

Guardian: connected teens, pause/resume, and unlink through `unlink_guardian`. Notifications now ignore revoked links.

Staff: overview, users, verification review, safety reports, disputes, flagged messages, and a closed support notice. Report status changes, dispute resolution, message removal, and support tickets still need backend RPCs or schema.

## Not verified against production

Production Supabase, production credentials, and production data were not used.
