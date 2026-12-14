# MORT account-deletion release plan — 2026-12-03

## Current state

- Production Supabase account-deletion worker is deployed at version 4.
- No production deletion requests are currently recorded, so the complete live request → worker → Auth identity deletion → receipt lifecycle has not been proven with a real request.
- The current `main` website route `/account-deletion` is a static email-instructions page.
- This branch adds the authenticated web flow: password or email-link verification, TOTP step-up when required, explicit DELETE confirmation, request submission, private status receipt, cancellation before processing, and receipt renewal.
- The existing backend contract is used; this change does not add a database migration or change production secrets.

## Safety model

- The page is force-dynamic and excluded from indexing.
- Request status is available only to the authenticated owner or through a high-entropy bearer receipt.
- Receipt values are stored hash-only by the backend and in an HTTP-only, same-site cookie in the browser.
- Account existence is not disclosed by the email-link flow.
- The flow never asks users to email passwords, MFA codes, identity documents, or payment details.
- Account deletion is a request, not an immediate promise of erasure; legal holds and safety/fraud retention remain subject to the published privacy policy.
- No production deletion request is submitted by CI or by the deployment smoke test.

## Deployment boundary

The preview branch is intentionally excluded from Vercel deployment. The normal website production deployment must occur only after review and explicit owner authorization. Do not deploy this branch directly to production.

## Required acceptance

1. Website CI passes on the exact PR head: legal publication checks, production-config tests, typecheck, ESLint, Next.js production build, and isolated HTTP route smoke.
2. Review the server actions and callback for account enumeration, MFA assurance, reauthentication, receipt privacy, and failure behavior.
3. Confirm the production database RPC signatures and the deployed account-deletion worker contract still match the web client.
4. After an authorized merge/deployment, perform non-destructive HTTP verification only. Do not submit a real deletion request during smoke testing.
5. Separately validate the complete deletion lifecycle in QA with a synthetic account, including cancellation, legal-hold path, Auth identity deletion, and status receipt.
6. Confirm the mobile app also exposes an in-app account-deletion entry point before Android/iOS store submission.

## External approvals still required

- Adult business owner approves the production website merge/deployment.
- Privacy/legal reviewer confirms the current deletion copy and retention exceptions.
- Store-release owner verifies Google Play and App Store account-deletion disclosures and in-app access.

