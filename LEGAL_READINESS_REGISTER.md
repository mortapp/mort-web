# MORT Legal and Regulatory Readiness Register

**Status:** `draft_attorney_review`  
**Date:** 2026-12-23  
**Scope:** Website, published `mortapp.org` legal pages, and observed product behavior.  
**Not legal advice.** This register is an engineering handoff for qualified counsel. It does not approve launch, invent a legal entity, or claim that any requirement is satisfied.

Operator identity currently published on `mortapp.org` Terms: “MORT, the trade name under which the MORT Platform at https://mortapp.org is operated.” The same Terms state that a registered legal-entity name and mailing address will be published at `https://legal.mortapp.org/` when established. This register does **not** invent an entity, address, registration number, or counsel approval.

`legal.mortapp.org` and `/safety` pages were inspected only and were not modified.

## 1. Intended audience and product role

| Item | Current documented position | Observed product behavior | Counsel question |
|---|---|---|---|
| Audience | Teens 13–17; adults/businesses; optional guardians | Signup/onboarding block under-13; teen role is DOB-derived | Confirm 13–17 remains the intended teen band in every operating state |
| Product | Marketplace intermediary for permitted one-off local services | Web copy describes a marketplace, not an employer or payroll service | Confirm intermediary vs employment/staffing classification on actual facts |
| Payments | `mortapp.org` Terms: MORT does not currently process real-world task payments | Web payments screens are read-only; Stripe runtime RPCs are status-only | Confirm when, if ever, payment processing may be described as enabled |

## 2. Indiana and federal child-labor rules

Federal FLSA child-labor rules and Indiana youth-employment rules can both apply. Calling work a “gig” does not create an exemption.

Items for counsel, not engineering conclusions:

- Age bands 13, 14–15, and 16–17 have different hour, occupation, and hazardous-work limits.
- Federal rules generally restrict 14- and 15-year-olds to specified nonagricultural occupations and hours, and prohibit hazardous occupations for workers under 18.
- Indiana youth-employment guidance and Indiana Code Title 22 may impose additional hour, permit, or recordkeeping duties.
- School-day vs non-school-day hours, night work, and local ordinances need a written operating plan before Teen participation is treated as open in a locality.

Current web controls: minimum age 13, teen job age range 13–17 on adult post form, prohibited-work lists in published Terms/Safety Rules. These controls are not a legal determination that a listed task is lawful.

## 3. Permitted ages and task categories

Published/web categories currently used by the website:

- yard_work, pet_care, tutoring, household_help, moving_help, tech_help, other

Published Terms/Safety Rules prohibit or restrict driving, roofing, hazardous machinery, chemicals, adult content, unsupervised intimate care, and similar work. Counsel should confirm:

- whether each live category is permitted for each teen age band in Indiana and any later state;
- whether “other” is too broad without a staff review gate;
- whether babysitting/household work inside a private residence needs additional supervision rules beyond current copy.

## 4. Minor contracts

`mortapp.org` Master Terms (MORT-LEGAL-2026-V5) state that a minor’s agreements and the effect of parental consent or ratification are governed by applicable law, and that guardian consent does not automatically make every teen agreement enforceable.

Counsel should review:

- teen assent vs guardian consent records;
- whether a teen can form a task agreement with an adult poster;
- disaffirmance rights;
- payment/payee clauses for minors.

## 5. Guardian consent vs actual app behavior

| Published `mortapp.org` Terms statement | Observed web/app behavior | Gap |
|---|---|---|
| Guardian must give verifiable consent before a teen account is enabled | Guardian Mode is optional; teens can complete onboarding and, depending on account approval, use marketplace surfaces without a linked guardian | Material mismatch |
| Guardian approval required for each task as specified | Some jobs set `requires_guardian_approval`; guardian dashboard treats an active link as standing consent for adult acceptance | Task-specific vs standing consent needs counsel review |
| Guardian Mode / payment authorization | Web now shows payment authorization on a separate guardian page from Guardian Mode pause/oversight | Confirm disclosures match actual Stripe guardian-owned account design |

Founder product decision recorded in mobile PR work: Guardian Mode remains optional, teen-controlled, mutually consented, and unlinkable. Mandatory guardian linking is not approved. Published Terms currently read as if guardian consent is required before enablement. Counsel must reconcile Terms with product behavior before launch claims are made.

## 6. Marketplace intermediary duties

Counsel should assess duties that may attach even if MORT is not the employer:

- accurate listing / prohibited-work enforcement;
- messaging safety and CSAM/grooming response;
- privacy of teen location and identity documents;
- complaint handling;
- payment, tax, and 1099-K duties if a payment feature is enabled;
- state marketplace, money-transmission, or consumer-protection rules if funds flow changes.

Web staff tools now call report, message-moderation, payment-dispute, and support RPCs and fail closed when those RPCs reject or are unavailable. Operational staffing and response times are not guaranteed.

## 7. COPPA and state privacy

- Product is 13+; under-13 accounts are blocked at signup.
- COPPA still requires a documented determination that the service is not directed to children under 13 and that actual knowledge of under-13 users is handled.
- Teens 13–17 are minors under many state privacy laws even when COPPA does not apply.
- Published Privacy Policy (MORT-PRIVACY-2026-10) states MORT does not sell Youth Worker personal information or use it for targeted advertising.
- Founder advertising rules implemented on web: no dashboard home banner ads for teens or adults; teens must not receive rewarded-ad requests; adult personalized ads remain available with opt-out; guardians have no control over teen reward ads.
- Indiana and other state teen/privacy statutes, plus App Store / Play declarations, need counsel review against actual SDKs. The website currently does not load an ad SDK.

## 8. 1099-K, tax, and Stripe guardian account ownership

Published Terms:

- Compensation is earned by the teen who performed the task.
- Guardian ownership of a processor or bank account does not change who earned the pay.
- 1099-K reporting, if any, depends on actual payment-settlement facts and current IRS thresholds.

Observed architecture (mobile/backend docs, not independently re-verified live here):

- Stripe Connect sandbox architecture exists; live money movement is disabled.
- Teen/guardian provider requirements are intended to be separate from optional Guardian Mode.
- Stripe’s own rules generally restrict account holders by age; a guardian-owned or representative account may be required.

Counsel and tax advisors must confirm payee identity, TIN collection, 1099-K issuer, and custodial-account treatment before any live payout.

## 9. Insurance and liability

Published Terms and Safety Rules: MORT does not currently provide insurance coverage for tasks. Verification is not a safety guarantee. Counsel should review limitation-of-liability, indemnity, and whether any insurance representation is required before public launch.

## 10. App Store and Google Play declarations

Counsel/owner should prepare store privacy labels from actual data practices, including:

- account, DOB/age, school email, identity documents, messages, approximate location, support, and payment data if later enabled;
- advertising ID / tracking declarations if mobile ads are enabled;
- data deletion and account-deletion URLs (`/account-deletion`);
- confirmation that teen rewarded ads are not requested.

This website branch does not submit store listings.

## 11. Advertising disclosures

Founder-approved rules used for web enforcement:

- Adult personalized ads enabled with opt-out.
- No dashboard home banner ads for teens or adults.
- No guardian controls over teen reward ads.
- Teens must not receive rewarded-ad requests.

If ads are later enabled on web or mobile, Privacy Policy, store labels, and any “personalized ads” notice must match the live SDK behavior. Current web code records adult opt-out only if `user_ad_preferences` is writable; otherwise the save fails closed.

## 12. Conflicting Terms: `legal.mortapp.org` vs `mortapp.org`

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

Counsel should designate one controlling Terms package, align contact points, and decide whether arbitration/class terms can apply to teens or guardians.

## 13. External approvals still required

- Qualified attorney review of this register and the controlling Terms/Privacy package
- Child-labor / Indiana youth-employment review for live task categories
- Privacy review for teen data, ads, and store labels
- Stripe / tax / 1099-K review before any live payment feature
- Owner authorization before production deploy, domain, or environment changes
- QA Supabase project for authenticated preview testing

No item in this register is marked approved.

## 14. Website completion metrics for counsel handoff

These figures describe engineering status only. They are not legal conclusions and do not authorize launch.

| Metric | Score |
|---|---|
| Engineering implementation completion | 93% |
| Engineering verification completion | 80% |
| Cross-system integration completion | 58% |
| Operational readiness | 50% |
| External launch authorization readiness | 15% |

Remaining legal gaps are unchanged: controlling Terms package, entity/address publication, child-labor review, privacy/ads review, and payment/tax review. This register remains `draft_attorney_review`.
