'use server'
import { redirect } from 'next/navigation'
import { requireUser, requireRole } from '@/lib/auth'

function v(fd: FormData, k: string) {
  const x = fd.get(k)
  return x == null ? null : String(x).trim()
}

function ticketError(message: string, ticketId?: string) {
  const path = ticketId ? `/app/support/${ticketId}` : '/app/support'
  redirect(`${path}?error=${encodeURIComponent(message)}`)
}

const TICKET_CATEGORIES = ['account', 'verification', 'safety', 'gig', 'payment', 'privacy', 'other']
const TICKET_STATUSES = ['open', 'in_progress', 'waiting_on_user', 'resolved', 'closed']
const TICKET_PRIORITIES = ['low', 'normal', 'high', 'urgent']

export async function createSupportTicket(formData: FormData) {
  const { supabase } = await requireUser()
  if (process.env.MORT_SUPPORT_TICKETS_ENABLED !== 'true') {
    ticketError('In-app support tickets are not enabled yet. Contact support@mortapp.org for help.')
  }
  const subject = v(formData, 'subject') || ''
  const category = v(formData, 'category') || ''
  const description = v(formData, 'description') || ''

  if (subject.length < 5 || subject.length > 120) {
    ticketError('Subject must be between 5 and 120 characters.')
  }
  if (!TICKET_CATEGORIES.includes(category)) {
    ticketError('Choose a valid support category.')
  }
  if (description.length < 10 || description.length > 4000) {
    ticketError('Describe the issue in 10 to 4,000 characters.')
  }

  const { data, error } = await supabase.rpc('create_my_support_ticket_v1', {
    p_subject: subject,
    p_category: category,
    p_description: description,
  })

  if (error) {
    if (error.code === 'PGRST202') {
      ticketError('The support backend is not deployed yet. Your ticket was not submitted.')
    }
    ticketError('Could not submit your support ticket. Please try again.')
  }
  if (data?.ok !== true || !data.ticket_id) {
    const messages: Record<string, string> = {
      authentication_required: 'Sign in before submitting a support ticket.',
      account_unavailable: 'This account cannot submit a support ticket.',
      subject_invalid: 'Subject must be between 5 and 120 characters.',
      category_invalid: 'Choose a valid support category.',
      description_invalid: 'Describe the issue in 10 to 4,000 characters.',
      ticket_rate_limited: 'You have reached the support-ticket limit for the last 24 hours.',
    }
    ticketError(messages[data?.code] || 'Could not submit your support ticket.')
  }

  redirect(`/app/support/${data.ticket_id}?message=${encodeURIComponent('Support ticket submitted.')}`)
}

export async function replyToTicket(formData: FormData) {
  const { supabase } = await requireUser()
  if (process.env.MORT_SUPPORT_TICKETS_ENABLED !== 'true') {
    ticketError('In-app support replies are not enabled yet. Contact support@mortapp.org for help.')
  }
  const ticketId = v(formData, 'ticket_id') || ''
  const body = v(formData, 'body') || ''

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticketId)) {
    ticketError('Invalid ticket. Return to your support list and try again.')
  }
  if (body.length < 1 || body.length > 4000) {
    ticketError('Reply must be between 1 and 4,000 characters.', ticketId)
  }

  const { data, error } = await supabase.rpc('reply_my_support_ticket_v1', {
    p_ticket_id: ticketId,
    p_body: body,
  })

  if (error) {
    if (error.code === 'PGRST202') {
      ticketError('The support reply backend is not deployed yet. No reply was sent.', ticketId)
    }
    ticketError('Could not send your reply. Refresh the ticket and try again.', ticketId)
  }
  if (data?.ok !== true) {
    const messages: Record<string, string> = {
      authentication_required: 'Sign in before replying.',
      message_invalid: 'Reply must be between 1 and 4,000 characters.',
      ticket_not_found: 'This ticket is unavailable.',
      ticket_closed: 'This ticket is closed. Create a new ticket if you still need help.',
    }
    ticketError(messages[data?.code] || 'Could not send your reply.', ticketId)
  }

  redirect(`/app/support/${ticketId}?message=${encodeURIComponent('Reply sent.')}`)
}

export async function updateSupportTicketStatus(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  if (process.env.MORT_SUPPORT_TICKETS_ENABLED !== 'true') {
    redirect('/app/admin?error=' + encodeURIComponent('Support review is disabled until the support database migration is deployed and approved.'))
  }
  const ticketId = v(formData, 'ticket_id') || ''
  const status = v(formData, 'status') || ''
  const priority = v(formData, 'priority') || ''
  const reason = v(formData, 'reason') || ''
  const message = v(formData, 'message') || ''
  const isInternal = v(formData, 'is_internal') === 'true'

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticketId)) {
    redirect('/app/admin?error=' + encodeURIComponent('Invalid support ticket. Refresh the queue and try again.'))
  }
  if (!TICKET_STATUSES.includes(status)) {
    redirect('/app/admin?error=' + encodeURIComponent('Choose a valid support status.'))
  }
  if (!TICKET_PRIORITIES.includes(priority)) {
    redirect('/app/admin?error=' + encodeURIComponent('Choose a valid support priority.'))
  }
  if (reason.length < 10 || reason.length > 1000) {
    redirect('/app/admin?error=' + encodeURIComponent('Enter an audit reason between 10 and 1,000 characters.'))
  }
  if (message.length > 4000) {
    redirect('/app/admin?error=' + encodeURIComponent('Support reply must be 4,000 characters or fewer.'))
  }

  const { data, error } = await supabase.rpc('admin_update_support_ticket_v1', {
    p_ticket_id: ticketId,
    p_status: status,
    p_priority: priority,
    p_reason: reason,
    p_message: message || null,
    p_is_internal: isInternal,
  })

  if (error) {
    if (error.code === 'PGRST202') {
      redirect('/app/admin?error=' + encodeURIComponent('The support-review backend is not deployed yet. No ticket changes were made.'))
    }
    redirect('/app/admin?error=' + encodeURIComponent('Support review failed. Refresh the queue and try again.'))
  }
  if (data?.ok !== true || String(data.ticket_id).toLowerCase() !== ticketId.toLowerCase()) {
    const messages: Record<string, string> = {
      staff_required: 'Active staff access is required to review support tickets.',
      ticket_id_required: 'A support ticket is required.',
      status_invalid: 'Choose a valid support status.',
      priority_invalid: 'Choose a valid support priority.',
      audit_reason_invalid: 'Enter an audit reason between 10 and 1,000 characters.',
      message_invalid: 'Support reply must be 4,000 characters or fewer.',
      ticket_not_found: 'This ticket no longer exists. Refresh the queue.',
    }
    redirect('/app/admin?error=' + encodeURIComponent(messages[data?.code] || 'Support review failed. No ticket changes were confirmed.'))
  }

  redirect('/app/admin?message=' + encodeURIComponent('Support ticket updated and recorded in the staff audit log.'))
}
