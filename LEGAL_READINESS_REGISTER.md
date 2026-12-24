# MORT Legal and Regulatory Readiness Register

**Status:** `draft_attorney_review`  
**Date:** 2026-12-24  
**Scope:** Website, published `mortapp.org` legal pages, and observed product behavior.  
**Not legal advice.** This register is an engineering handoff for qualified counsel. It does not approve launch, invent a legal entity, or claim that any requirement is satisfied.

Operator identity currently published on `mortapp.org` Terms: “MORT, the trade name under which the MORT Platform at https://mortapp.org is operated.” The same Terms state that a registered legal-entity name and mailing address will be published at `https://legal.mortapp.org/` when established. This register does **not** invent an entity, address, registration number, EIN, or counsel approval.

`legal.mortapp.org` and public `/safety` pages were inspected only and were not modified.

## How counsel should use this register

Each section below has: (1) the current published or observed fact, (2) the evidence location, and (3) a structured question. Answers belong to counsel. Engineering will not treat silence as approval.

## 1. Indiana LLC formation and operator identity

| Item | Current fact | Evidence | Attorney question |
|---|---|---|---|
| Trade name | Terms identify “MORT” as a trade name | `mortapp.org/legal/terms` | Is “MORT” available as an Indiana assumed name, and who is the legal operator? |
| Entity | No registered legal-entity name is published | Terms; this register | Should an Indiana LLC be formed before any public launch claim? |
| Address | Terms say a mailing address will be published when established | Terms | What registered-agent and mailing-address disclosures are required? |
| Authority | No formation document, EIN, or counsel approval is on file | Engineering record | What documents must exist before Terms can name an operator? |

Do not invent an LLC name, filing number, or address in product copy.

## 2. Intended audience and product role

| Item | Current documented position | Observed product behavior | Counsel question |
|---|---|---|---|
| Audience | Teens 13–17; adults/businesses; optional guardians | Signup/onboarding block under-13; teen role is DOB-derived | Confirm 13–17 remains the intended teen band in every operating state |
| Product | Marketplace intermediary for permitted one-off local services | Web copy describes a marketplace, not an employer or payroll service | Confirm intermediary vs employment/staffing classification on actual facts |
| Payments | `mortapp.org` Terms: MORT does not currently process real-world task payments | Web payments screens are read-only; Stripe runtime RPCs are status-only | Confirm when, if ever, payment processing may be described as enabled |

## 3. Indiana and federal child-labor rules

Federal FLSA child-labor rules and Indiana youth-employment rules can both apply. Calling work a “gig” does not create an exemption.

Evidence: adult post-job form limits ages 13–17; Terms/Safety Rules list prohibited work; website does not collect work permits.

Attorney questions:

1. Which FLSA age bands (13, 14–15, 16–17) may use each live category?
2. Which Indiana Code Title 22 hour, permit, or recordkeeping duties apply if the teen is an employee of the adult poster rather than an independent contractor?
3. What school-day, night-work, and local-ordinance limits must be enforced in product, not only in copy?
4. Is a written operating plan required before Teen participation is treated as open in Indianapolis or elsewhere in Indiana?

Current web controls are not a legal determination that a listed task is lawful.

## 4. Ages 13–17 and permitted task categories

Published/web categories currently used by the website:

- yard_work, pet_care, tutoring, household_help, moving_help, tech_help, other

Published Terms/Safety Rules prohibit or restrict driving, roofing, hazardous machinery, chemicals, adult content, unsupervised intimate care, and similar work.

Attorney questions:

1. Is each live category permitted for each teen age band in Indiana and any later state?
2. Is “other” too broad without a staff review gate? Production job review uses `mort_review_job` for `under_review` listings.
3. Does babysitting or household work inside a private residence need supervision rules beyond current copy?
4. Must prohibited-work lists be age-banded rather than universal?

## 5. Minor contractual capacity

`mortapp.org` Master Terms (MORT-LEGAL-2026-V5) state that a minor’s agreements and the effect of parental consent or ratification are governed by applicable law, and that guardian consent does not automatically make every teen agreement enforceable.

Evidence: teen applications use `submit_job_application`; adult acceptance uses `update_my_job_application_status_v3`; guardian linking is optional and invite-based.

Attorney questions:

1. Can a 13–17 user form a task agreement with an adult poster?
2. What disaffirmance rights apply, and how should Terms describe them?
3. Do payment/payee clauses for minors require guardian involvement even when Guardian Mode is optional?
4. Does Indiana law require a parent signature for any live paid task?

## 6. Guardian consent vs actual app behavior

| Published `mortapp.org` Terms statement | Observed web/app behavior | Gap |
|---|---|---|
| Guardian must give verifiable consent before a teen account is enabled | Guardian Mode is optional; teens can complete onboarding and, depending on account approval, use marketplace surfaces without a linked guardian | Material mismatch |
| Guardian approval required for each task as specified | Some jobs set `requires_guardian_approval`; guardian dashboard treats an active link as standing consent for adult acceptance | Task-specific vs standing consent needs counsel review |
| Guardian Mode / payment authorization | Payment authorization is a separate page from Guardian Mode pause/oversight | Confirm disclosures match actual Stripe guardian-owned account design |
| Consent RPC | Production `mort_set_guardian_consent` is disabled; linking uses the one-time invite flow | Terms must not describe a consent button the product does not offer |

Founder product decision recorded in mobile PR work: Guardian Mode remains optional, teen-controlled, mutually consented, and unlinkable. Mandatory guardian linking is not approved. Published Terms currently read as if guardian consent is required before enablement.

Attorney questions:

1. Must Terms be rewritten so optional Guardian Mode matches product behavior?
2. Is invite-based mutual consent sufficient for the consent standard counsel selects?
3. What notice is required when a guardian unlinks?

## 7. Marketplace intermediary duties

Counsel should assess duties that may attach even if MORT is not the employer:

- accurate listing / prohibited-work enforcement;
- messaging safety and CSAM/grooming response;
- privacy of teen location and identity documents;
- complaint handling;
- payment, tax, and 1099-K duties if a payment feature is enabled;
- state marketplace, money-transmission, or consumer-protection rules if funds flow changes.

Web staff tools call `admin_update_report_status` against `safety_reports`, message-moderation, payment-dispute, and support RPCs and fail closed when those RPCs reject or are unavailable. Operational staffing and response times are not guaranteed.

## 8. COPPA and state privacy

- Product is 13+; under-13 accounts are blocked at signup.
- COPPA still requires a documented determination that the service is not directed to children under 13 and that actual knowledge of under-13 users is handled.
- Teens 13–17 are minors under many state privacy laws even when COPPA does not apply.
- Published Privacy Policy (MORT-PRIVACY-2026-10) states MORT does not sell Youth Worker personal information or use it for targeted advertising.
- Founder advertising rules implemented on web: no dashboard home banner ads for teens or adults; teens must not receive rewarded-ad requests; adult personalized ads remain available with opt-out; guardians have no control over teen reward ads.
- The website currently does not load an ad SDK.

Attorney questions:

1. Is the service directed to children under 13 under COPPA’s multi-factor test?
2. Which Indiana or other state teen-privacy statutes apply to 13–17 users?
3. What deletion, access, and parental-request process must `/account-deletion` and support actually perform?
4. Do school-email and identity-document collections need a separate minor notice?

## 9. 1099-K, tax, and Stripe account ownership

Published Terms:

- Compensation is earned by the teen who performed the task.
- Guardian ownership of a processor or bank account does not change who earned the pay.
- 1099-K reporting, if any, depends on actual payment-settlement facts and current IRS thresholds.

Observed architecture (Mort PR #155, not live-applied here):

- Stripe Connect sandbox architecture exists; live money movement is disabled.
- `get_my_stripe_payout_status` is intended to resolve guardian-owned accounts for teens without exposing provider ids.
- Teen/guardian provider requirements are intended to be separate from optional Guardian Mode.
- Stripe’s own rules generally restrict account holders by age; a guardian-owned or representative account may be required.

Attorney and tax questions:

1. Who is the payee for tax purposes if a guardian owns the Connect account?
2. Who collects TIN/W-9 data, and when?
3. Who is the 1099-K issuer if live payouts are later enabled?
4. Does a custodial or representative account create money-transmission or fiduciary duties?
5. Must Terms stay silent on live payouts until Stripe written approval exists?

## 10. Insurance and liability

Published Terms and Safety Rules: MORT does not currently provide insurance coverage for tasks. Verification is not a safety guarantee.

Attorney questions:

1. Are limitation-of-liability and indemnity clauses enforceable against minors and guardians?
2. Is any insurance representation required before public launch?
3. What incident-response duties attach if a teen is harmed on a listed task?
4. Does the website’s fail-closed staff tooling change the duty analysis?

## 11. Advertising disclosures

Founder-approved rules used for web enforcement:

- Adult personalized ads enabled with opt-out.
- No dashboard home banner ads for teens or adults.
- No guardian controls over teen reward ads.
- Teens must not receive rewarded-ad requests.

The website records adult opt-out only if `user_ad_preferences` is writable; otherwise the save fails closed. No ad SDK is loaded.

Attorney questions:

1. If ads are later enabled, what Privacy Policy and “personalized ads” notice is required?
2. Does a teen-facing marketplace create extra ad-disclosure duties even when teen ads are blocked?
3. Must store labels match the website’s no-SDK state?

## 12. App Store and Google Play declarations

Counsel/owner should prepare store privacy labels from actual data practices, including:

- account, DOB/age, school email, identity documents, messages, approximate location, support, and payment data if later enabled;
- advertising ID / tracking declarations if mobile ads are enabled;
- data deletion and account-deletion URLs (`/account-deletion`);
- confirmation that teen rewarded ads are not requested.

This website branch does not submit store listings.

Attorney questions:

1. Which data types must appear on Apple and Google labels for the current 13–17 product?
2. Are “Data Not Collected” claims available if the website and app share a backend?
3. What age-rating and parental-control answers are accurate?

## 13. Conflicting Terms: `legal.mortapp.org` vs `mortapp.org`

Inspected 2026-12-23. Neither site was modified.

| Topic | `mortapp.org/legal/terms` (bundled MORT-LEGAL-2026-V5) | `legal.mortapp.org/terms/` (effective 2026-10-10) |
|---|---|---|
| Geography | United States / Indiana framing | Nationwide U.S. Terms |
| Acceptance | Affirmative I Agree; teen assent and guardian consent described as separate | Also allows continued use after notice where permitted |
| Guardian | Guardian consent before teen account enablement; task-specific approval language | Teen assent; guardian authorization “may” be required |
| Payments | States MORT does not currently process real-world task payments | Describes payment processing “where enabled” |
| Disputes | States these Terms do not require teen/guardian arbitration, jury waiver, or class waiver | Incorporates an Arbitration Agreement with class and jury waivers |
| Contact | support@mortapp.org | mortapp.help@gmail.com |
| Entity | Trade name MORT; registered entity/address to be published when established | Publisher: MORT; mailing address to be published when established |

Attorney questions:

1. Which package controls if both remain published?
2. Can arbitration, class, or jury waivers apply to teens or guardians?
3. Which contact point is the official legal notice address?
4. Must one site be taken down or redirected before launch claims are made?

## 14. External approvals still required

- Qualified attorney review of this register and the controlling Terms/Privacy package
- Indiana LLC / operator-identity decision and publication
- Child-labor / Indiana youth-employment review for live task categories
- Privacy review for teen data, ads, and store labels
- Stripe / tax / 1099-K review before any live payment feature
- Owner authorization before production deploy, domain, or environment changes
- QA Supabase project for authenticated preview testing

No item in this register is marked approved.

## 15. Website completion metrics for counsel handoff

These figures describe engineering status only. They are not legal conclusions and do not authorize launch. Pass 3 weighting math is in `MORT_PASS_3_COMPLETION_REPORT.md`.

This register remains `draft_attorney_review`.
