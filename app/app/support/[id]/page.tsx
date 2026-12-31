import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { replyToTicket } from '../actions'
export const dynamic = 'force-dynamic'

export default async function TicketDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams?: Promise<Record<string, string>>
}) {
  const { id } = await params
  const sp = await searchParams
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('get_my_support_ticket_thread', { p_ticket_id: id })
  const ticket = data?.ticket
  const messages = Array.isArray(data?.messages) ? data.messages : []
  const unavailable = !!error || data?.ok === false || !ticket

  return (
    <>
      <PageHeaderWithActions title="Support" eyebrow={unavailable ? 'Ticket unavailable' : (ticket.case_number || 'Support ticket')}>
        <Link href="/app/support" className="btn ghost sm">← Support</Link>
      </PageHeaderWithActions>
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />
      {unavailable ? (
        <div className="warning-box" role="status">
          In-app ticket history is unavailable until the production support schema and its access policies are reconciled. Contact <a href="mailto:support@mortapp.org">support@mortapp.org</a>.
        </div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <h3>{ticket.subject || 'Support case'}</h3>
              <Status value={ticket.status} />
            </div>
          </div>
          <div className="card" style={{ marginBottom: 16 }}>
            {!messages.length ? (
              <p style={{ fontSize: 13 }}>No messages on this ticket yet.</p>
            ) : (
              messages.map((message: any) => (
                <div key={message.id} style={{ marginBottom: 12 }}>
                  <p className="muted" style={{ fontSize: 12 }}>{message.sender_kind || 'user'} · {message.created_at ? new Date(message.created_at).toLocaleString() : ''}</p>
                  <p>{message.body}</p>
                </div>
              ))
            )}
          </div>
          {ticket.status !== 'closed' && (
            <form action={replyToTicket} className="card form">
              <input type="hidden" name="ticket_id" value={ticket.id} />
              <label>
                Reply
                <textarea name="message" required minLength={2} maxLength={4000} rows={4} />
              </label>
              <SubmitButton pendingLabel="Sending…">Send reply</SubmitButton>
            </form>
          )}
        </>
      )}
    </>
  )
}
