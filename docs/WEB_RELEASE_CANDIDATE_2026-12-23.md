# MORT web release candidate — 2026-12-23

Branch: `cursor/web-release-2026-12-5e50`

This branch combines:

- PR #48 (`47d9277`) trust, privacy, verification, safety-report, staff-role, and sandbox Stripe work
- PR #49 (`3e87f72`) public-site, role dashboards, route gates, and preview isolation
- Follow-up fixes for leftover `reports` reads, lint, QA configuration, and CI lint coverage

It does not merge to `main`, deploy production, or change legal terms text.

## Legal conflict left unchanged

Live pages still disagree:

- `https://mortapp.org/legal/terms` (V5) states that the Terms do not require arbitration.
- `https://legal.mortapp.org/dispute-resolution` requires binding individual arbitration and class-action waiver.

Counsel and the owner must choose one terms set. This branch does not edit either text.
