import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status, EmptyState } from '@/components/ui'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { createSupportTicket } from './actions'
export const dynamic = 'force-dynamic'

export default async function Support({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  const { supabase, user } = await requireUser()

  const supportEnabled = process.env.MORT_SUPPORT_TICKETS_ENABLED === 'true'
  let tickets: any[] | null = null
  let loadError: string | null = null
  if (supportEnabled) {
    const { data, error } = await supabase.from('support_tickets').select('*').eq('requester_id', user.id).order('created_at', { ascending: false })
    if (error) loadError = 'Support tickets could not be loaded. Refresh and try again.'
    else tickets = data
  }

  return (
    <>
      <PageHeaderWithActions title="Support" eyebrow="We're here to help" description="Safety issues are always reviewed first. For emergencies, contact local emergency services." />
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />

      {loadError && (
        <div className="warning-box" style={{ marginBottom: 20 }}>
          <strong>⚠️ Support tickets could not load</strong>
          <p style={{ marginTop: 6, fontSize: 13 }}>{loadError}</p>
        </div>
      )}

      <div className="grid two" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3>New ticket</h3>
          {supportEnabled ? (
            <>
              <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>Do not include passwords, full payment details, or identity-document images. Safety issues are prioritized.</p>
              <form action={createSupportTicket} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
                <div>
                  <label className="small" htmlFor="support-subject">Subject</label>
                  <input id="support-subject" name="subject" minLength={5} maxLength={120} required placeholder="Briefly describe what you need help with." />
                </div>
                <div>
                  <label className="small" htmlFor="support-category">Category</label>
                  <select id="support-category" name="category" defaultValue="account" required>
                    <option value="account">Account</option>
                    <option value="verification">Verification</option>
                    <option value="safety">Safety concern</option>
                    <option value="gig">Gig or application</option>
                    <option value="payment">Payment question</option>
                    <option value="privacy">Privacy</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="small" htmlFor="support-description">How can we help?</label>
                  <textarea id="support-description" name="description" minLength={10} maxLength={4000} rows={5} required placeholder="Describe the issue. Include relevant dates or gig IDs, but do not share passwords or full financial details." style={{ width: '100%' }} />
                </div>
                <SubmitButton>Submit support ticket</SubmitButton>
              </form>
            </>
          ) : (
            <div className="warning-box" role="status" style={{ marginTop: 12 }}>
              In-app tickets are not enabled yet. Contact <a href="mailto:support@mortapp.org">support@mortapp.org</a> while the secure ticket workflow is being deployed.
            </div>
          )}
          <p style={{ marginTop: 16, fontSize: 13 }}>For an immediate safety concern, use the <Link href="/app/safety">Safety Center</Link>. For emergencies, contact local emergency services.</p>
        </div>

        <div>
          <h3 style={{ marginBottom: 12 }}>My tickets</h3>
          {!supportEnabled ? (
            <p className="muted" style={{ fontSize: 13 }}>Your in-app ticket history will appear here once the secure support workflow is enabled.</p>
          ) : !tickets?.length ? (
            <EmptyState icon="🎧" title="No tickets yet" text="Submitted tickets will show up here." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {tickets.map((t: any) => (
                <Link key={t.id} href={`/app/support/${t.id}`} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <h3 style={{ fontSize: 14 }}>{t.subject}</h3>
                    <Status value={t.status} />
                  </div>
                  <p style={{ fontSize: 12, marginTop: 4 }}>{t.category} · {new Date(t.created_at).toLocaleDateString()}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
