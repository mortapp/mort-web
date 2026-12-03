# Admin review and support rollout gates

These features are implemented in the integration branch but remain disabled until their database migrations are approved, applied, and verified.

## Server-only environment flags

Both flags default to disabled when unset. Do not expose them through `NEXT_PUBLIC_*`.

| Flag | Required database migration | Enable only after |
|---|---|---|
| `MORT_ADMIN_REPORT_REVIEW_ENABLED` | `20261203230000_admin_safety_report_review_rpc.sql` | The staff-only report RPC is present, execute grants are limited to authenticated callers, active staff checks pass, and status/severity changes write audit records atomically |
| `MORT_SUPPORT_TICKETS_ENABLED` | `20261203233000_support_ticket_workflow.sql` | Ticket tables, RLS, read-only client grants, owner isolation, staff-only internal notes, caller-bound RPCs, rate limits, and audit logging pass regression tests |

The admin UI and server actions both enforce these flags. A missing or unset flag prevents table queries and mutations; the browser cannot override the server-side gate.

## Required deployment order

1. Reconcile the complete production migration baseline. Do not apply these migrations while the production-replica baseline is incomplete or its function fingerprint differs.
2. Review the exact SQL migration files and run the database regression suite against an isolated production-shaped replica.
3. Apply the approved database migrations through the normal reviewed release process.
4. Verify the deployed RPC signatures, RLS policies, grants, owner isolation, staff authorization, and audit events.
5. Only then set the corresponding server-only Vercel environment flag and redeploy the website.
6. Run synthetic teen, adult, admin, and moderator smoke tests. Confirm requesters cannot read other tickets or internal notes and cannot update ticket or report rows directly.

## Support handling constraints

- No ticket attachments or identity-document uploads are supported by this workflow.
- Users are warned not to submit passwords, full payment details, or identity-document images.
- Internal staff notes are not visible to requesters.
- Ticket reads are restricted to the requester and active staff; direct client writes are revoked and all writes go through guarded RPCs.
- A support retention schedule, staff response SLA, escalation owner, and moderation playbook must be approved before enabling the inbox for real users.

## Current state

The code and migration sources are present in the consolidated integration PRs. Neither environment flag should be enabled until the database baseline is reconciled and the migrations are independently validated. No production migration, production deployment, payment activation, or identity-document intake is authorized by this document.
