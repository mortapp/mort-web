import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { replyToTicket } from '../actions'
export const dynamic = 'force-dynamic'

export default async function TicketDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams?: Promise<Record<string, string>> }) {
  const { id } = await params
  const sp = await searchParams
  const { supabase, user, profile } = await requireUser()

  if (process.env.MORT_SUPPORT_TICKETS_ENABLED !== 'true') {
    return (
      <>
        <PageHeaderWithActions title="Support" eyebrow="Ticket unavailable">
          <Link href="/app/support" className="btn ghost sm">← My tickets</Link>
        </PageHeaderWithActions>
        <div className="warning-box" role="status">In-app support tickets are not enabled yet. Contact <a href="mailto:support@mortapp.org">support@mortapp.org</a> for help.</div>
      </>
    )
  }

  const { data: ticket, error: ticketError } = await supabase.from('support_tickets').select('*').eq('id', id).maybeSingle()
  if (ticketError || !ticket) {
    return (<><PageHeaderWithActions title="Ticket" eyebrow="Support" /><div className="error">{ticketError?.message || 'Ticket not found.'}</div></>)
  }
  const isOwner = ticket.requester_id === user.id
  const isStaff = profile?.role === 'admin' || profile?.role === 'moderator'
  if (!isOwner && !isStaff) return <div className="error">You don&apos;t have access to this ticket.</div>

  const { data: msgs, error: messagesError } = await supabase.from('support_ticket_messages').select('*').eq('ticket_id', id).order('created_at', { ascending: true })
  const visibleMessages = isStaff ? (msgs || []) : (msgs || []).filter((message: any) => !message.is_internal)
  const canReply = isOwner && !['resolved', 'closed'].includes(ticket.status)

  return (
    <>
      <PageHeaderWithActions title={ticket.subject} eyebrow={`Support · ${ticket.category}`}>
        <Link href="/app/support" className="btn ghost sm">← My tickets</Link>
        <Status value={ticket.status} />
      </PageHeaderWithActions>
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />

      <div className="card" style={{ marginBottom: 16 }}>
        <p>{ticket.description || 'Support conversation'}</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="message-list">
          {messagesError ? (
            <div className="warning-box" role="alert">
              Replies could not be loaded. Refresh the page and try again.
            </div>
          ) : !msgs?.length ? <p style={{ fontSize: 13 }}>No replies yet.</p> : null}
          {visibleMessages.map((m: any) => (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: m.sender_id === user.id ? 'flex-end' : 'flex-start' }}>
              <div className={`message-bubble ${m.sender_id === user.id ? 'mine' : 'theirs'}`}>
                {m.is_internal && isStaff ? <strong>Internal staff note · </strong> : null}{m.body}
              </div>
              <div className="message-meta">{m.sender_id === ticket.requester_id ? 'You' : 'MORT support'} · {new Date(m.created_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>

      {canReply ? (
        <form action={replyToTicket} className="card" style={{ display: 'grid', gap: 12 }}>
          <input type="hidden" name="ticket_id" value={id} />
          <label className="small" htmlFor="support-reply">Reply to MORT support</label>
          <textarea id="support-reply" name="body" minLength={1} maxLength={4000} rows={4} required placeholder="Add information that will help us resolve your request." style={{ width: '100%' }} />
          <SubmitButton>Send reply</SubmitButton>
        </form>
      ) : (
        <div className="warning-box" role="status">
          This ticket is closed. Create a new ticket if you still need help.
        </div>
      )}
    </>
  )
}
