# MORT Web Test Results

**Date:** 2026-12-23  
**Branch:** `cursor/mort-web-complete-1a88`

Commands were run locally in this workspace. No production credentials were used. Build used a publishable placeholder key.

## Automated checks

### `npm run test:production-config`
**Result:** PASS  
70 tests, 0 failures.

Includes existing contract tests plus:
- preview/development cannot use the production Supabase project
- role path gates and teen `requireRole` checks
- public/auth copy contract

### `npm run typecheck`
**Result:** PASS  
`tsc --noEmit`

### `npm run lint`
**Result:** PASS with 2 existing warnings
- `@next/next/no-page-custom-font` in `app/layout.tsx`
- `@next/next/no-img-element` in `components/verification-uploader.tsx`

A pre-existing `react-hooks/set-state-in-effect` error in `components/date-of-birth-age-input.tsx` was fixed so full-repo lint could pass.

### `npm run verify:legal`
**Result:** PASS  
All four legal versions and SHA-256 hashes match the verified production snapshot.

### `npm run build`
**Result:** PASS  
Next.js 16.4.5 production build completed. New routes present:
- `/app/notifications`
- `/app/adult/assignments`
- `/app/adult/reviews`
- `/robots.txt`
- `/sitemap.xml`

Environment used:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://jxbnrkasktbhtiujkhay.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_build_placeholder
NEXT_PUBLIC_SITE_URL=https://mortapp.org
```

`VERCEL_ENV` was unset, matching GitHub Actions. Preview isolation is enforced only when `VERCEL_ENV` is `preview` or `development`.

### Preview isolation probe
**Result:** PASS
- Runtime `getSupabaseOrigin(..., 'preview')` still rejects the production project.
- Preview `next build` with `VERCEL_ENV=preview` and the production URL now completes, and CSP omits the production Supabase origin so the preview cannot connect to production data.

### `node scripts/account-deletion-public-smoke.mjs`
**Result:** PASS  
Public deletion and existing navigation smoke checks passed.

### `npm audit --omit=dev`
**Result:** PASS  
0 production vulnerabilities.

### `npm audit`
**Result:** development-only findings remain
- 8 moderate findings in the lint toolchain
- 1 critical `cross-spawn` advisory in a development dependency (`>=7.0.0 <7.1.1`)

These were not force-fixed because the available forced remediation is incompatible with the current Next lint stack.

## Local runtime checks
Production server: `npm run start -- --port 3000`

| Check | Result |
|---|---|
| `GET /` | 200, marketplace title and copy |
| `GET /login` | 200, title `Sign in · MORT` |
| `GET /app` signed out | 307 to `/login?next=%2Fapp...` |
| `GET /app/teen/jobs` signed out | 307 to login with return path |
| `GET /robots.txt` | 200 |
| `GET /sitemap.xml` | 200 |
| `GET /safety` | 200, page left unchanged |

## Browser checks
Headless browser verification covered homepage, theme toggle, anchors, teen/hiring chooser, login, signup, signed-out `/app` redirect, `/safety`, and mobile 390px/360px.

Fixed during verification:
- mobile overflow in the posting section
- missing mobile section menu
- clipped mobile CTA
- unstyled signup journey rail
- light-theme hero overlays

Authenticated dashboard flows were not exercised because no authorized role test accounts were available.

## Production read-only checks
| URL | Result |
|---|---|
| `https://mortapp.org` | 200, Vercel, production Supabase CSP origin |
| `https://www.mortapp.org` | 308 to `https://mortapp.org/` |
| `https://mort-web.vercel.app` | 200, same production Supabase CSP origin |
| `https://mortapp.org/app` | 307 to login |
| `https://mortapp.org/auth/callback` | 307 to login when no code is present |
| `https://mortapp.org/robots.txt` | 404 on current production; added in this branch |
| `https://legal.mortapp.org` | 200, not modified |

## Not verified
- Vercel Preview/Production environment variable scopes
- Live role-account dashboard sessions
- Production RLS with cross-user IDs
- Email/OAuth provider configuration
- This branch’s Vercel preview URL until the pull request deployment finishes
