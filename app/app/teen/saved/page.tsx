import { requireRole } from '@/lib/auth'
import { centsToDollars } from '@/lib/money'
import { PageHeaderWithActions, EmptyState, JobCard } from '@/components/ui'
import { listTeenOpenJobsByIds } from '@/lib/teen-job-feed'
export const dynamic = 'force-dynamic'

export default async function Saved() {
  const { supabase, user } = await requireRole(['teen'])
  // Read only the teen-owned saved IDs. Jobs themselves must be resolved via
  // the sanctioned marketplace RPC because direct jobs-table reads are hidden
  // from teen accounts by profile RLS.
  const { data: saved, error: savedError } = await supabase
    .from('saved_jobs')
    .select('job_id')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const savedIds = (saved || []).map((item: { job_id: string }) => item.job_id)
  const feed = !savedError && savedIds.length
    ? await listTeenOpenJobsByIds(supabase, savedIds)
    : { jobs: [], missingIds: [], incomplete: false, error: null }
  const loadError = savedError || feed.error
  const items = feed.jobs || []

  return (
    <>
      <PageHeaderWithActions title="Saved jobs" eyebrow="Teen" description="Jobs you've bookmarked to apply to later." />
      {loadError && <div className="warning-box" role="alert">Saved jobs could not be loaded. Refresh and try again.</div>}
      {!loadError && feed.incomplete && (
        <div className="warning-box" role="status">Some saved jobs could not be checked yet. Refresh later to see whether they are still available.</div>
      )}
      {!loadError && !feed.incomplete && feed.missingIds.length > 0 && (
        <div className="warning-box" role="status">{feed.missingIds.length} saved job{feed.missingIds.length === 1 ? ' is' : 's are'} no longer available in the open-job feed.</div>
      )}
      {!loadError && !savedIds.length ? (
        <EmptyState icon="🔖" title="No saved jobs" text="Save jobs from the job detail page." href="/app/teen/jobs" action="Browse jobs" />
      ) : loadError ? null : !items.length ? (
        <EmptyState icon="📁" title="No saved jobs currently available" text="Your saved listings may have closed or been removed. Browse the current open jobs to find another opportunity." href="/app/teen/jobs" action="Browse open jobs" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((job) => (
            <JobCard
              key={job.id}
              id={job.id}
              title={job.title || 'Saved job'}
              category={job.category}
              city={job.city}
              state={job.region || job.state}
              description={job.description}
              payLabel={job.pay_label || centsToDollars(job.pay_amount_cents)}
              status={job.status}
              requiresGuardianApproval={job.requires_guardian_approval}
              href={`/app/teen/jobs/${job.id}`}
            />
          ))}
        </div>
      )}
    </>
  )
}
