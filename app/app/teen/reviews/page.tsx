import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, EmptyState, Status } from '@/components/ui'
export const dynamic = 'force-dynamic'

export default async function TeenReviews() {
  const { supabase, user } = await requireRole(['teen'])
  const { data: apps } = await supabase
    .from('job_applications')
    .select('job_id')
    .eq('applicant_id', user.id)
  const jobIds = [...new Set((apps || []).map((app: any) => app.job_id).filter(Boolean))]

  const reviewsQuery = jobIds.length
    ? await supabase.from('reviews').select('*').in('job_id', jobIds).order('created_at', { ascending: false }).limit(50)
    : { data: [] as any[], error: null }

  const reviewsUnavailable = !!reviewsQuery.error
  const reviews = (reviewsQuery.data || []).filter((review: any) => !review.subject_id || review.subject_id === user.id)

  return (
    <>
      <PageHeaderWithActions
        title="Reviews"
        eyebrow="Teen"
        description="Reviews appear here when the production reviews table is available to your account. Completing a job does not automatically publish a public rating."
      />
      {reviewsUnavailable && (
        <div className="warning-box" role="status" style={{ marginBottom: 20 }}>
          Reviews could not be loaded from the current backend. No review write action is offered on the website until a guarded review workflow is confirmed.
        </div>
      )}
      {!reviewsUnavailable && !reviews.length ? (
        <EmptyState title="No reviews yet" text="When a completed job has a recorded review, it will appear here." href="/app/teen/active" action="View active jobs" />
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
    </>
  )
}
