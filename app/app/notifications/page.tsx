import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, EmptyState, Status } from '@/components/ui'
export const dynamic = 'force-dynamic'

type Notice = { id: string; title: string; detail: string; href: string; when?: string; status?: string }

export default async function NotificationsPage() {
  const { supabase, user, profile } = await requireUser()
  const notices: Notice[] = []
  const role = profile?.role

  if (role === 'teen') {
    const { data: apps } = await supabase
      .from('job_applications')
      .select('id, status, updated_at, jobs(title)')
      .eq('applicant_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(20)
    for (const app of apps || []) {
      notices.push({
        id: `app-${app.id}`,
        title: app.jobs?.title || 'Application update',
        detail: `Application status: ${app.status}`,
        href: '/app/teen/applications',
        when: app.updated_at,
        status: app.status,
      })
    }
  }

  if (role === 'adult' || role === 'admin') {
    const { data: jobs } = await supabase.from('jobs').select('id').eq('poster_id', user.id)
    const jobIds = (jobs || []).map((job: any) => job.id)
    if (jobIds.length) {
      const { data: apps } = await supabase
        .from('job_applications')
        .select('id, status, updated_at, jobs(title)')
        .in('job_id', jobIds)
        .order('updated_at', { ascending: false })
        .limit(20)
      for (const app of apps || []) {
        notices.push({
          id: `adult-app-${app.id}`,
          title: app.jobs?.title || 'Applicant update',
          detail: `Applicant status: ${app.status}`,
          href: '/app/adult/applications',
          when: app.updated_at,
          status: app.status,
        })
      }
    }
  }

  if (role === 'guardian') {
    const { data: connections } = await supabase
      .from('guardian_links')
      .select('teen_user_id, status, updated_at')
      .eq('guardian_user_id', user.id)
      .eq('status', 'active')
    const teenIds = (connections || []).map((row: any) => row.teen_user_id)
    if (teenIds.length) {
      const { data: pings } = await supabase
        .from('safety_pings')
        .select('id, status, created_at, note')
        .in('teen_id', teenIds)
        .order('created_at', { ascending: false })
        .limit(20)
      for (const ping of pings || []) {
        notices.push({
          id: `ping-${ping.id}`,
          title: ping.status === 'needs_help' ? 'Teen requested help' : 'Safety ping',
          detail: ping.note || `Status: ${ping.status}`,
          href: '/app/guardian',
          when: ping.created_at,
          status: ping.status,
        })
      }
    }
  }

  const { data: conversations } = await supabase
    .from('conversations')
    .select('id, updated_at, jobs(title), conversation_members(user_id)')
    .eq('status', 'active')
    .order('updated_at', { ascending: false })
    .limit(10)
  for (const conversation of conversations || []) {
    const mine = (conversation.conversation_members || []).some((member: any) => member.user_id === user.id)
    if (!mine) continue
    notices.push({
      id: `msg-${conversation.id}`,
      title: conversation.jobs?.title || 'Conversation',
      detail: 'Job conversation updated',
      href: `/app/messages/${conversation.id}`,
      when: conversation.updated_at,
    })
  }

  notices.sort((a, b) => new Date(b.when || 0).getTime() - new Date(a.when || 0).getTime())

  return (
    <>
      <PageHeaderWithActions
        title="Notifications"
        eyebrow="Account activity"
        description="This page lists recent in-app activity from jobs, applications, messages, and authorized guardian updates. Push, SMS, and email alerts are not sent from the website."
      />
      {!notices.length ? (
        <EmptyState title="No recent activity" text="Updates will appear here when applications, messages, or authorized safety activity change." href="/app" action="Back to dashboard" />
      ) : (
        <div className="grid two">
          {notices.slice(0, 30).map((notice) => (
            <Link key={notice.id} href={notice.href} className="card hoverable" style={{ textDecoration: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <h3 style={{ fontSize: 16 }}>{notice.title}</h3>
                {notice.status && <Status value={notice.status} />}
              </div>
              <p style={{ marginTop: 8, fontSize: 14 }}>{notice.detail}</p>
              {notice.when && <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>{new Date(notice.when).toLocaleString()}</p>}
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
