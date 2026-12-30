This is website. The website rollback plan applies only if the owner later merges and deploys this branch.

# Website Rollback Plan

This pull request has not been merged.

If it is later deployed:

1. Promote the previous `mort-web` production deployment.
2. Do not roll back `mort-legal` or `mort-site` as a substitute unless those projects were also changed by the merge.
3. This branch adds no production migration. If the owner separately applies the job-feed proposal, roll that function back with the backend process.
4. Leave RLS, Auth, and CSP enabled.
