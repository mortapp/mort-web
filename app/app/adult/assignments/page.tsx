import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, EmptyState, Status, CategoryPill } from '@/components/ui'
export const dynamic = 'force-dynamic'

export default async function AdultAssignments() {
  const { supabase, user, profile } = await requireRole(['adult', 'admin'])
  let query = supabase
    .from('job_assignments')
    .select('id, status, created_at, teen_user_id, adult_user_id, application_id, jobs(title, category, city, region, status), job_applications(status)')
    .order('created_at', { ascending: false })
    .limit(50)
  if (profile?.role !== 'admin') query = query.eq('adult_user_id', user.id)
  const { data: assignments, error } = await query

  return (
    <>
      <PageHeaderWithActions
        title="Assignments"
        eyebrow="Adult"
        description="Accepted work for jobs you posted. Messaging opens from the related application."
      >
        <Link href="/app/adult/applications" className="btn">Applicants</Link>
      </PageHeaderWithActions>
      {error && <div className="warning-box" role="alert">Assignments could not be loaded. Refresh and try again.</div>}
      {!error && !assignments?.length ? (
        <EmptyState title="No assignments yet" text="Accepted applications become assignments here." href="/app/adult/applications" action="Review applicants" />
      ) : (
        <div className="grid two">
          {(assignments || []).map((assignment: any) => (
            <div className="card" key={assignment.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <h3>{assignment.jobs?.title || 'Assigned job'}</h3>
                <Status value={assignment.status || assignment.jobs?.status || assignment.job_applications?.status} />
              </div>
              <div style={{ marginTop: 8 }}><CategoryPill category={assignment.jobs?.category} /></div>
              <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>
                {[assignment.jobs?.city, assignment.jobs?.region].filter(Boolean).join(', ') || 'Location unavailable'}
              </p>
              <div className="row-actions" style={{ marginTop: 12 }}>
                <Link href="/app/messages" className="btn ghost sm">Messages</Link>
                <Link href="/app/adult/jobs" className="btn sm">My jobs</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
