import { isPersonalEmail, PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE } from '@/lib/school-email.mjs'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status, MetricCard } from '@/components/ui'
import { CountUp } from '@/components/count-up'
import { dashboardHomeForRole } from '@/lib/route-access.mjs'
import { listTeenOpenJobs } from '@/lib/teen-job-feed'
import { listMyJobApplications } from '@/lib/my-applications'
export const dynamic = 'force-dynamic'

export default async function Dashboard() {
  const { supabase, user, profile } = await requireUser()
  if (profile?.role === 'admin') redirect('/app/admin')
  if (profile?.role === 'adult') redirect('/app/adult')
  if (profile?.role === 'teen' && isPersonalEmail(user?.email)) {
    redirect('/app/onboarding?next=' + encodeURIComponent('/app/adult') + '&transferred=personal_email&message=' + encodeURIComponent(PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE))
  }
  if (profile?.role === 'guardian') redirect('/app/guardian')
  if (profile?.role !== 'teen') redirect(dashboardHomeForRole(profile?.role))
  if (!profile?.onboarding_completed_at || profile?.account_status !== 'active') {
    redirect('/app/onboarding?message=' + encodeURIComponent('Complete onboarding and wait for account approval before opening the dashboard.'))
  }

  const [openJobs, appsListed] = await Promise.all([
    listTeenOpenJobs(supabase, { limit: 50 }),
    listMyJobApplications(supabase),
  ])
  const jobsCount = openJobs.jobs.length
  const appsCount = appsListed.applications.length
  const activeCount = appsListed.applications.filter((application) => application.status === 'accepted').length
  const recentApps = appsListed.applications.slice(0, 5)

  return (
    <>
      <PageHeaderWithActions
        title={`Welcome${profile?.display_name ? `, ${profile.display_name}` : ''}`}
        eyebrow="Teen overview"
        description="Find nearby jobs, track applications, and review recorded earnings. MORT does not employ you or process payroll."
      >
        <Link href="/app/teen/jobs" className="btn primary">Browse jobs</Link>
        <Link href="/app/payments" className="btn">Payments</Link>
        <Link href="/app/notifications" className="btn">Notifications</Link>
      </PageHeaderWithActions>

      <div className="stats">
        <MetricCard icon="🪪" label="Account" value={<span style={{ textTransform: 'capitalize' }}>{profile?.role}</span>} sub={<Status value={profile?.verification_status} />} />
        <MetricCard icon="💼" label="Open jobs" value={<CountUp value={jobsCount ?? 0} />} sub="available now" color="var(--accent-blue)" />
        <MetricCard icon="📋" label="Applications" value={<CountUp value={appsCount ?? 0} />} sub={`${activeCount ?? 0} accepted`} />
        <MetricCard icon="⚙️" label="Active work" value={<CountUp value={activeCount ?? 0} />} sub="accepted applications" />
      </div>

      <div className="grid three" style={{ marginBottom: 24 }}>
        <Link className="card hoverable" href="/app/teen/jobs" style={{ textDecoration: 'none' }}>
          <h3>Gig discovery</h3>
          <p style={{ fontSize: 'var(--text-sm)', marginTop: 6 }}>Browse open local jobs and apply when your account is eligible.</p>
        </Link>
        <Link className="card hoverable" href="/app/teen/applications" style={{ textDecoration: 'none' }}>
          <h3>Applications</h3>
          <p style={{ fontSize: 'var(--text-sm)', marginTop: 6 }}>See submitted, shortlisted, accepted, and closed applications.</p>
        </Link>
        <Link className="card hoverable" href="/app/teen/active" style={{ textDecoration: 'none' }}>
          <h3>Active assignments</h3>
          <p style={{ fontSize: 'var(--text-sm)', marginTop: 6 }}>Open accepted jobs, upload proof when requested, and follow job status.</p>
        </Link>
        <Link className="card hoverable" href="/app/teen/earnings" style={{ textDecoration: 'none' }}>
          <h3>Earnings record</h3>
          <p style={{ fontSize: 'var(--text-sm)', marginTop: 6 }}>Review recorded job pay. This is a ledger, not a payment account.</p>
        </Link>
        <Link className="card hoverable" href="/app/messages" style={{ textDecoration: 'none' }}>
          <h3>Messaging</h3>
          <p style={{ fontSize: 'var(--text-sm)', marginTop: 6 }}>Job conversations open after an application is accepted.</p>
        </Link>
        <Link className="card hoverable" href="/app/profile" style={{ textDecoration: 'none' }}>
          <h3>Account settings</h3>
          <p style={{ fontSize: 'var(--text-sm)', marginTop: 6 }}>Review profile details, verification status, and appearance.</p>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>Recent applications</h3>
        {!recentApps?.length ? (
          <p style={{ fontSize: 14, color: 'var(--muted)' }}>No applications yet. Browse jobs to get started.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Job</th><th>Status</th><th>Submitted</th></tr></thead>
              <tbody>
                {recentApps.map((app: any) => (
                  <tr key={app.id}>
                    <td>{app.jobs?.title || 'Job'}</td>
                    <td><Status value={app.status} /></td>
                    <td>{app.created_at ? new Date(app.created_at).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
