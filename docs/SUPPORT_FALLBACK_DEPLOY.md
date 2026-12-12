# Deploy the support fallback

Production has no `support_tickets` table. These steps publish the fail-closed website and Edge Functions. They do not create the support schema and they do not enable payments.

Project: `jxbnrkasktbhtiujkhay`. Do not run `supabase db push`.

## 1. Confirm the website build

From a checkout of `mortapp/mort-web` at `main` (`edbf225` or later):

```bash
npm ci
npm run test:production-config
npm run build
```

`prebuild` runs the support contract. It must prove the Support page, ticket page, and admin dashboard do not query `support_tickets` or `support_ticket_messages`.

## 2. Publish the website

`main` is the production branch. If Vercel is connected, push of `main` starts the production deployment. Otherwise, in the Vercel project for mortapp.org, deploy the latest `main` commit to Production.

Do not set `MORT_SUPPORT_TICKETS_ENABLED`. Leave it unset or `false`.

After the deployment is Ready, open `/app/support` while signed in. The page must show `support@mortapp.org` and Safety Center, with no database error.

## 3. Apply the database guard

In the Supabase SQL editor for `jxbnrkasktbhtiujkhay`, run the contents of `supabase/migrations/20261205045000_support_authorize_fail_closed.sql` from `mortapp/Mort` `main`, then record the migration:

```sql
insert into supabase_migrations.schema_migrations (version, name)
select '20261205045000', 'support_authorize_fail_closed'
where not exists (
  select 1 from supabase_migrations.schema_migrations where version = '20261205045000'
);
```

Success means the statement committed. `support_internal_authorize()` stays false until `support_tickets`, `support_ticket_messages`, and `support_begin_chat` all exist.

## 4. Deploy only the closed support functions

From `mortapp/Mort` at `241da71` or later, linked to `jxbnrkasktbhtiujkhay`:

```bash
supabase functions deploy support-chat --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-create-ticket --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-escalate --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-admin-copilot --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-evaluation-runner --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-feedback --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-intent-classify --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-kb-search --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-report-ai-response --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-retention-cleanup --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-safety-triage --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-tool-execute --project-ref jxbnrkasktbhtiujkhay
supabase functions deploy support-upload-authorize --project-ref jxbnrkasktbhtiujkhay
```

Do not deploy Stripe functions. Do not set `SUPPORT_SCHEMA_READY`. Unset, the deployed functions return HTTP 503 with `support_temporarily_unavailable` and `support@mortapp.org`.

`support-evidence-url` already stops when its authorize RPC is missing. Leave it deployed as-is.

## 5. Do not do these

- Do not run `supabase db push`.
- Do not create `support_tickets` in this pass.
- Do not set `verification_intake_approved` to true.
- Do not turn on Stripe live mode, payouts, or Connect.
- Do not merge draft PR #148.
