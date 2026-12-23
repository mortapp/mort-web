# MORT Web Test Results

**Date:** 2026-12-23  
**Branch:** `cursor/mort-web-dashboards-qa-bc4e`  
**Commit tested:** `041c2f5dd188c010592936ba03b40e553280c814`

Commands were run locally in this workspace. No production credentials were used. Build used a publishable placeholder key. Skipped tests were not counted as passes.

## Automated checks

### `npm run test:production-config`
**Result:** PASS  
84 tests, 0 failures, 0 skipped.

Includes PR #49 contract tests plus:
- staff report/dispute/message/support validation and RPC wiring
- ad-policy enforcement
- role payment visibility
- retired Supabase refusal
- signed-out proxy and auth callback source checks

### `npm run typecheck`
**Result:** PASS  
`tsc --noEmit`

### `npm run lint`
**Result:** PASS with 2 existing warnings
- `@next/next/no-page-custom-font` in `app/layout.tsx`
- `@next/next/no-img-element` in `components/verification-uploader.tsx`

### `npm run verify:legal`
**Result:** PASS  
All four legal versions and SHA-256 hashes match the verified production snapshot.

### `npm run build`
**Result:** PASS  
Next.js 16.4.5 production build completed. New route present:
- `/app/guardian/payments`

Environment used:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://jxbnrkasktbhtiujkhay.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_build_placeholder
NEXT_PUBLIC_SITE_URL=https://mortapp.org
```

`VERCEL_ENV` was unset, matching GitHub Actions. Preview isolation is enforced when `VERCEL_ENV` is `preview` or `development`.

### `npm run test:routes`
**Result:** PASS  
Signed-out `/app`, `/app/teen/jobs`, `/app/adult`, `/app/guardian`, `/app/admin`, `/app/payments`, and `/app/support` returned 307 to login. Security headers and production CSP origin were present. Retired project origin was absent. `/safety` returned 200.

### `node scripts/account-deletion-public-smoke.mjs`
**Result:** PASS  
Public deletion and existing navigation smoke checks passed.

## Counts

| Suite | PASS | FAIL | BLOCKED | SKIPPED |
|---|---|---|---|---|
| `test:production-config` | 84 | 0 | 0 | 0 |
| typecheck | 1 | 0 | 0 | 0 |
| lint | 1 | 0 | 0 | 0 |
| verify:legal | 1 | 0 | 0 | 0 |
| build | 1 | 0 | 0 | 0 |
| route smoke | 1 | 0 | 0 | 0 |
| account-deletion smoke | 1 | 0 | 0 | 0 |
| Live role-account dashboard sessions | 0 | 0 | 1 | 0 |
| Authenticated preview QA | 0 | 0 | 1 | 0 |

## Browser checks
Headless browser verification covered homepage, login, signed-out `/app` redirect, `/safety`, `/legal/terms`, and theme toggle. Homepage rendered the near-black theme and `#00FF88` logo accent. Authenticated dashboard flows were not exercised because no authorized role test accounts or QA Supabase project were available.

## Not verified
- Vercel Preview/Production environment variable scopes
- Live role-account dashboard sessions
- Production RLS with cross-user IDs
- Whether production currently exposes every staff/support/payment RPC this branch calls
- Email/OAuth provider configuration
