This is website. The website rollback plan applies only if this branch is later merged and deployed by the owner.

# Website Rollback Plan

This pull request has not been merged or deployed.

If the owner later merges and deploys it:

1. In Vercel, promote the previous production deployment of the root website project. Do not roll back `mort-legal` as a substitute for the website.
2. Leave production Supabase unchanged. This branch does not add a database migration.
3. If Preview was pointed at a QA Supabase project, leave Production variables unchanged.
4. Confirm `https://mortapp.org` serves the previous deployment and that `/login` still loads.
5. Do not roll back by disabling RLS, Auth, or CSP.

If the merge has not happened, close or leave PR #49 unmerged. No production rollback is required.
