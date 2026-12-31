# MORT Web Test Results

**Date:** 2026-12-31  
**Branch:** `cursor/mort-web-dashboards-qa-bc4e`  
**Pass:** Founder UI consistency and teen school-email policy  
**Commit tested:** `b4d91b16467047a1f14ff4fe84bb28728441d60c`

Commands were run locally in this workspace. No production credentials were used. Build used a publishable placeholder key. Skipped tests were not counted as passes.

## Weighted completion metrics

| Metric | Score |
|---|---|
| Engineering implementation completion | 93% |
| Engineering verification completion | 80% |
| Cross-system integration completion | 58% |
| Operational readiness | 50% |
| External launch authorization readiness | 15% |

Verification is below implementation because authenticated role sessions and live RPC/RLS checks remain blocked.

## Automated checks

### `npm run test:production-config`
**Result:** PASS  
114 tests, 0 failures, 0 skipped.

Includes prior contract tests plus:
- job-search sanitization
- four-role journey source contracts
- cross-role path gates, including `/app/teen/reviews` and `/app/guardian/payments`
- sitemap/robots/metadata/security-header contracts
- RPC inventory and fail-closed role gates
- staff job review, account restore, and proof-review validation

### `npm run typecheck`
**Result:** PASS  
`tsc --noEmit`

### `npm run lint`
**Result:** PASS  
0 errors, 0 warnings.

### `npm run verify:legal`
**Result:** PASS  
All four legal versions and SHA-256 hashes match the verified production snapshot.

### `npm run build`
**Result:** PASS  
Next.js 16.4.5 production build completed. New route present:
- `/app/teen/reviews`

Environment used:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://jxbnrkasktbhtiujkhay.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_build_placeholder
NEXT_PUBLIC_SITE_URL=https://mortapp.org
```

The production build set `VERCEL_ENV=production` because an unset environment now refuses the production Supabase origin. Preview isolation is enforced when `VERCEL_ENV` is `preview`, `development`, or unset.

### `npm run test:routes`
**Result:** PASS  
Signed-out `/app`, `/app/teen/jobs`, `/app/teen/reviews`, `/app/adult`, `/app/business`, `/app/business/post-job`, `/app/guardian`, `/app/guardian/payments`, `/app/admin`, `/app/payments`, `/app/support`, and `/app/safety` returned 307 to login. Security headers and production CSP origin were present. Retired project origin was absent. `/safety` returned 200. `/sitemap.xml` listed `/safety` and omitted `/app`. `/robots.txt` disallowed `/app`. Unknown paths returned 404.

### `node scripts/account-deletion-public-smoke.mjs`
**Result:** PASS  
Public deletion and existing navigation smoke checks passed.

## Counts

| Suite | PASS | FAIL | BLOCKED | SKIPPED |
|---|---|---|---|---|
| `test:production-config` | 114 | 0 | 0 | 0 |
| typecheck | 1 | 0 | 0 | 0 |
| lint | 1 | 0 | 0 | 0 |
| verify:legal | 1 | 0 | 0 | 0 |
| build | 1 | 0 | 0 | 0 |
| route smoke | 1 | 0 | 0 | 0 |
| account-deletion smoke | 1 | 0 | 0 | 0 |
| Public browser checks | 8 | 0 | 0 | 0 |
| Live role-account dashboard sessions | 0 | 0 | 1 | 0 |
| Authenticated preview QA | 0 | 0 | 1 | 0 |

## Browser checks
Headless Chrome verification covered homepage, login, signup, reset password, update password, and signed-out redirects for `/app/onboarding?next=%2Fapp%2Fteen%2Fjobs`, `/app/admin`, `/app/teen/jobs`, `/app/adult`, and `/app/business`. Those pages rendered the near-black theme, green primary buttons, and the teen school-email notice on login and signup. Authenticated admin, onboarding, teen, adult, and business dashboards were not opened because no authorized role test accounts or QA Supabase project were available.

## Not verified
- Vercel Preview/Production environment variable scopes
- Live role-account dashboard sessions
- Production RLS with cross-user IDs
- Whether production currently exposes every staff/support/payment/incident RPC and table this branch calls
- Email/OAuth provider configuration
