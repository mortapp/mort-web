import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, Status, MetricCard } from '@/components/ui'
import { CountUp } from '@/components/count-up'
import { Toast } from '@/components/toast'
import { PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE } from '@/lib/school-email.mjs'
export const dynamic = 'force-dynamic'

export default async function Adult({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = await searchParams
  const { supabase, user, profile } = await requireRole(['adult','admin'])
  const { data: myJobIds } = await supabase.from('jobs').select('id').eq('poster_id', user.id)
  const jobIdList = (myJobIds || []).map((j: any) => j.id)
  const [
    { count: jobsCount },
    { count: appsCount },
  ] = await Promise.all([
    Promise.resolve({ count: jobIdList.length }),
    jobIdList.length
      ? supabase.rpc('get_my_job_applications').then(({ data }) => ({ count: ((data?.items || []) as { status: string }[]).filter((item) => ['submitted','shortlisted'].includes(item.status)).length }))
      : Promise.resolve({ count: 0 }),
  ])

  const isApproved = profile?.role === 'admin' || profile?.verification_status === 'approved' || profile?.verification_status === 'verified'

  return (
    <>
      <Toast message={sp?.transferred === 'personal_email' ? undefined : sp?.message} />
      {sp?.transferred === 'personal_email' && (
        <section className="adult-transfer-banner" role="alert" aria-labelledby="adult-home-transfer-title">
          <div className="adult-transfer-copy">
            <p className="eyebrow">AUTOMATIC ACCOUNT SWITCH · ADULT</p>
            <h2 id="adult-home-transfer-title">Switched to an Adult account</h2>
            <p>{PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE}</p>
          </div>
          <form action="/auth/signout" method="POST" className="adult-transfer-actions">
            <button type="submit" className="btn ghost">Sign out &amp; use school email</button>
          </form>
        </section>
      )}
      <PageHeaderWithActions
        title="Adult / Business"
        eyebrow="Post local jobs"
        description="Post local jobs, review applicants, and manage accepted work. MORT is a marketplace, not an employer or payroll service."
      >
        <Status value={profile?.verification_status} />
        {isApproved && <Link href="/app/adult/post-job" className="btn primary">+ Post job</Link>}
        <Link href="/app/adult/assignments" className="btn">Assignments</Link>
        <Link href="/app/payments" className="btn">Payments</Link>
        <Link href="/app/notifications" className="btn">Notifications</Link>
      </PageHeaderWithActions>

      {!isApproved && (
        <div className="warning-box" style={{marginBottom:24}}>
          <strong>⚠️ Verification required before posting</strong>
          <p style={{marginTop:6,fontSize:14}}>Adults must be verified by MORT admin before posting jobs or accepting teen workers. <a href="/app/verify" style={{color:'var(--warning)',fontWeight:600}}>Submit verification →</a></p>
        </div>
      )}

      <div className="stats" style={{marginBottom:24}}>
        <MetricCard icon="💼" label="My jobs posted" value={<CountUp value={jobsCount || 0} />} />
        <MetricCard icon="👥" label="Pending applicants" value={<CountUp value={appsCount || 0} />} color={appsCount ? 'var(--warning)' : undefined} />
        <MetricCard icon="✅" label="Verification" value={<Status value={profile?.verification_status} />} />
        <MetricCard icon="🪪" label="Role" value={<span style={{textTransform:'capitalize'}}>{profile?.role}</span>} />
      </div>

      <div className="grid three">
        <Link className="card" href="/app/verify" style={{textDecoration:'none'}}>
          <div className="card-icon-tile blue">✅</div>
          <h3>Verify account</h3>
          <p style={{fontSize:14,marginTop:6}}>Submit or check your adult/business verification status.</p>
          <div style={{marginTop:16}}><Status value={profile?.verification_status} /></div>
        </Link>
        <Link className={`card ${isApproved ? 'highlight' : ''}`} href="/app/adult/post-job" style={{textDecoration:'none'}}>
          <div className="card-icon-tile">➕</div>
          <h3>Post a job</h3>
          <p style={{fontSize:14,marginTop:6}}>Create a local job listing for eligible teens in your area.</p>
          {!isApproved && <p style={{fontSize:12,color:'var(--danger)',marginTop:8}}>Requires verification</p>}
        </Link>
        <Link className="card" href="/app/adult/applications" style={{textDecoration:'none'}}>
          <div className="card-icon-tile yellow">👥</div>
          <h3>Review applicants</h3>
          <p style={{fontSize:14,marginTop:6}}>Shortlist, accept, or reject applications for jobs you posted.</p>
          {(appsCount || 0) > 0 && <div style={{marginTop:12,fontSize:13,color:'var(--warning)',fontWeight:700}}>{appsCount} pending</div>}
        </Link>
        <Link className="card" href="/app/adult/jobs" style={{textDecoration:'none'}}>
          <div className="card-icon-tile">📁</div>
          <h3>My jobs</h3>
          <p style={{fontSize:14,marginTop:6}}>View and manage all your posted job listings.</p>
        </Link>
        <Link className="card" href="/app/messages" style={{textDecoration:'none'}}>
          <div className="card-icon-tile blue">💬</div>
          <h3>Messages</h3>
          <p style={{fontSize:14,marginTop:6}}>Communicate with accepted teen workers safely.</p>
        </Link>
        <Link className="card" href="/app/payments" style={{textDecoration:'none'}}>
          <div className="card-icon-tile">💳</div>
          <h3>Payment prefs</h3>
          <p style={{fontSize:14,marginTop:6}}>Set your preferred payment method for teens.</p>
        </Link>
      </div>
    </>
  )
}
