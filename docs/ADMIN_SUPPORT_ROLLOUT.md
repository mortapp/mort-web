# Admin review and support rollout gates

These capabilities are intentionally split because the production database currently contains the safety-report table but does not contain the support-ticket/chatbot tables required by the existing MORT support service.

## Safety report review

Server-only flag: `MORT_ADMIN_REPORT_REVIEW_ENABLED`

Required migration: `20261203230000_admin_safety_report_review_rpc.sql` in mobile PR #148.

The admin report-review UI and server action remain disabled unless the flag is exactly `true`. The backend RPC must be deployed and independently verified first:

- The public RPC is `SECURITY INVOKER`.
- Only authenticated callers may execute it.
- The private mutation checks the caller's active admin/moderator role.
- Status and severity are validated server-side.
- A required reason and before/after audit record are written atomically with the report change.

Do not enable this flag until the production baseline is reconciled, the migration has been applied through the reviewed release process, and RPC grants/role checks/audit behavior pass on an isolated production-shaped replica.

## Support tickets and MORT Guide

**In-app website support remains disabled.** The active production schema currently has none of the following core support tables: `support_conversations`, `support_messages`, `support_tickets`, `support_ticket_messages`, `support_user_preferences`, or `support_kb_documents`.

The repository already contains a mature support architecture and migration history. Do not create a second incompatible ticket schema. Recover and reconcile the canonical support migration chain, including its support tables, RLS policies, internal staff authorization, human queue/assignment, audit events, chatbot conversations, evidence, knowledge base, retention, and RPC contracts.

The integration Edge Function source has a server-only `SUPPORT_SCHEMA_READY` gate that defaults closed unless explicitly set to `true`. That guard is **not present in the currently deployed production Edge Function source**. The deployed `support-create-ticket`, `support-chat`, `support-escalate`, `support-admin-copilot`, `support-upload-authorize`, and `support-retention-cleanup` shared runtime still attempts the legacy support RPC flow and calls `public.support_internal_authorize()`, which is absent from the live database. Do not describe production support Edge Functions as fail-closed or operational. Keep the integration guard in place and deploy it only after the canonical schema/RPC chain has been restored and reviewed.

The integration website branch shows an email fallback to `support@mortapp.org` and performs no query against missing ticket tables. The latest website `main` source now removes the unsupported `public.support_tickets` queries from the user Support and ticket-detail pages. The admin dashboard on `main` still queries `public.support_tickets` and fails against the live schema. PR #48 gates the admin query behind `MORT_SUPPORT_TICKETS_ENABLED`; while false/unset, no admin support query is issued. The PR has not been merged, and no Vercel production deployment has been verified. The integration website already has a server-only `MORT_SUPPORT_TICKETS_ENABLED` guard; keep it unset or `false`. It is an extra fail-closed UI/server-action gate, not evidence that the support backend is ready. Do not set it to `true` or expose it through `NEXT_PUBLIC_*` until the canonical production support schema, RPCs, and Edge Function guard are deployed and independently verified.

## Required deployment order

1. Reconcile the complete production migration baseline. Do not apply a support migration or enable any support endpoint while the production-replica baseline is incomplete or its function fingerprint differs.
2. Recover the canonical support migration source files from protected history/backup and compare their dependencies with the current production schema. Do not guess migration bodies or recreate tables in parallel.
3. Replay the reviewed migrations on an isolated production-shaped replica. Validate ticket ownership, private messages/internal notes, staff assignments, moderator/admin permissions, evidence authorization, rate limits, audit events, retention, and chatbot safety behavior.
4. Apply the approved support migration set through the normal reviewed release process.
5. Verify the deployed support Edge Functions, RPC signatures, Storage policies, grants, and owner/staff isolation.
6. Only then set the server-only Edge Function `SUPPORT_SCHEMA_READY=true` and redeploy the affected Edge Functions.
7. For report review, independently apply and verify its migration before enabling `MORT_ADMIN_REPORT_REVIEW_ENABLED=true`.
8. Run synthetic teen, adult, admin, and moderator smoke tests. Confirm guardians cannot read a teen's private support conversation, requesters cannot read another user's ticket or internal notes, and direct client writes are denied.

## Operational prerequisites

Before support is enabled for real users, approve the support retention schedule, staff response SLA, escalation owner, moderation playbook, on-call coverage, and safety incident workflow. No ticket attachment or identity-document collection is enabled by this website fallback.

## Current state

- Report-review source and UI are present but gated pending database application and verification.
- Website integration support-ticket UI/actions/queries are intentionally absent until the canonical support backend is restored.
- Production website `main` still queries the missing `support_tickets` table in both the user Support page and admin dashboard; PR #48 removes those queries, but is not merged/deployed.
- The production support tables and `support_internal_authorize()` RPC are currently absent from the live catalog.
- Production support Edge Functions do not yet include the integration source's `SUPPORT_SCHEMA_READY` guard; their deployed runtime calls the absent authorization RPC.
- No production migration, production deployment, support secret change, payment activation, or identity-document intake is authorized by this document.
