import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, EmptyState, Status } from '@/components/ui'
export const dynamic = 'force-dynamic'

export default async function AdultReviews() {
  const { supabase, user, profile } = await requireRole(['adult', 'admin'])
  const { data: jobs } = await supabase.from('jobs').select('id, title, status').eq('poster_id', user.id)
  const jobIds = (jobs || []).map((job: any) => job.id)

  const reviewsQuery = jobIds.length
    ? await supabase.from('reviews').select('*').in('job_id', jobIds).order('created_at', { ascending: false }).limit(50)
    : { data: [] as any[], error: null }

  const reviewsUnavailable = !!reviewsQuery.error
  const reviews = reviewsQuery.data || []

  return (
    <>
      <PageHeaderWithActions
        title="Reviews"
        eyebrow="Adult"
        description="Reviews appear here when the production reviews table is available to your account. Completing a job does not automatically publish a public rating."
      />
      {reviewsUnavailable && (
        <div className="warning-box" role="status" style={{ marginBottom: 20 }}>
          Reviews could not be loaded from the current backend. No review write action is offered on the website until a guarded review workflow is confirmed.
        </div>
      )}
      {!reviewsUnavailable && !reviews.length ? (
        <EmptyState title="No reviews yet" text="When a completed job has a recorded review, it will appear here." href="/app/adult/assignments" action="View assignments" />
      ) : (
        <div className="grid two">
          {reviews.map((review: any) => (
            <div className="card" key={review.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <h3>Job review</h3>
                {review.rating != null && <Status value={`${review.rating}`} />}
              </div>
              <p style={{ marginTop: 8, fontSize: 14 }}>Production reviews store a rating only. Written comments are not enabled on this catalog.</p>
            </div>
          ))}
        </div>
      )}
      {profile?.role === 'admin' && (
        <p className="muted" style={{ marginTop: 16 }}>Administrator view is limited to records this account is authorized to read.</p>
      )}
    </>
  )
}
