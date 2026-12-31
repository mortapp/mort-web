import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { createSupportTicket } from './actions'
export const dynamic = 'force-dynamic'

export default async function Support({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  const { supabase } = await requireUser()
  const { data: tickets, error } = await supabase.rpc('list_my_support_tickets')
  const ticketList = Array.isArray(tickets) ? tickets : []
  const unavailable = !!error

  return (
    <>
      <PageHeaderWithActions
        title="Support"
        eyebrow="We're here to help"
        description="Safety issues are always reviewed first. For emergencies, contact local emergency services."
      />
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />

      {unavailable && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3>Contact MORT support</h3>
          <div className="warning-box" role="status" style={{ marginTop: 12 }}>
            In-app support tickets are temporarily unavailable while the production support database is reconciled.
          </div>
          <p style={{ marginTop: 12 }}>
            Email <a href="mailto:support@mortapp.org">support@mortapp.org</a> for account or general support.
            For an immediate safety concern, use the <Link href="/app/safety">Safety Center</Link>.
            For emergencies, contact local emergency services.
          </p>
        </div>
      )}

      {!unavailable && (
        <>
          <form action={createSupportTicket} className="card form" style={{ marginBottom: 24, maxWidth: 640 }}>
            <h3>Open a support ticket</h3>
            <label>
              Category
              <select name="category" defaultValue="other">
                <option value="account_sign_in">Account</option>
                <option value="verification">Verification</option>
                <option value="job_application">Job application</option>
                <option value="payment_compensation">Payment</option>
                <option value="report_block">Safety / report</option>
                <option value="privacy_deletion">Privacy / deletion</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>
              Subject
              <input name="subject" required minLength={4} maxLength={120} />
            </label>
            <label>
              Message
              <textarea name="message" required minLength={10} maxLength={2000} rows={5} />
            </label>
            <p className="muted" style={{ fontSize: 12 }}>Do not include passwords, verification codes, full card numbers, or identity documents.</p>
            <SubmitButton pendingLabel="Submitting…">Submit ticket</SubmitButton>
          </form>

          <div className="card">
            <h3 style={{ marginBottom: 16 }}>Your tickets</h3>
            {!ticketList.length ? (
              <p style={{ fontSize: 13 }}>No support tickets yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Case</th><th>Subject</th><th>Status</th><th>Updated</th></tr></thead>
                  <tbody>
                    {ticketList.map((ticket: any) => (
                      <tr key={ticket.id}>
                        <td><Link href={`/app/support/${ticket.id}`}>{ticket.case_number || ticket.id.slice(0, 8)}</Link></td>
                        <td>{ticket.subject || 'Support case'}</td>
                        <td><Status value={ticket.status} /></td>
                        <td>{ticket.updated_at ? new Date(ticket.updated_at).toLocaleString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
