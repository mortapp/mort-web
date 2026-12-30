This is website. The website checklist is for owner review only. This branch was not deployed.

# Website Deployment Checklist

Do not use this checklist as authorization to deploy.

1. Keep production untouched until the owner approves a merge.
2. Connect the root Next.js app to a Vercel project named for this website. Do not treat `mort-site` or `mort-legal` as that project.
3. Set Preview and Development variables, names only:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL`
4. Confirm Preview `NEXT_PUBLIC_SUPABASE_URL` is not `https://jxbnrkasktbhtiujkhay.supabase.co`.
5. Confirm Production `VERCEL_ENV=production` and Production Supabase URL remains `https://jxbnrkasktbhtiujkhay.supabase.co`.
6. Fix teen job visibility in the backend and retest discovery with a teen account.
7. Re-run `npm run test:production-config`, `npm run typecheck`, `npm run lint`, and `npm run build`.
8. Retest signed-in teen, adult, guardian, and staff journeys on the QA project.
9. Leave `/safety` and `legal.mortapp.org` to their owners.
10. Do not activate payments.
