This is website. The website deployment checklist is for the owner. This agent did not merge or deploy.

# Website Deployment Checklist

1. Confirm live `list_open_jobs_page` returns jobs for a teen. If it raises SQLSTATE 54023, apply the reviewed proposal through the normal backend process. Do not apply it from this website branch automatically.
2. Confirm the `mort-web` Vercel project still deploys `main`. It has published no GitHub deployment since 2026-12-14.
3. Set Preview variables `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` to a non-production project.
4. Confirm production builds set `VERCEL_ENV=production`.
5. Re-run tests, typecheck, lint, and build.
6. Do not merge until those checks pass on the final commit.
