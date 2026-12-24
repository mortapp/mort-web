'use server'
import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser, requireRole } from '@/lib/auth'
import {
  rpcFailureMessage,
  rpcSucceeded,
  validateSupportReply,
  validateSupportStatusChange,
  validateSupportTicketCreate,
} from '@/lib/staff-moderation.mjs'

function v(fd: FormData, k: string) {
  const x = fd.get(k)
  return x == null ? null : String(x).trim()
}

function supportUnavailable(path: string, detail?: string) {
  const message = detail
    ? `In-app support is unavailable: ${detail}`
    : 'In-app support tickets are unavailable until the production support RPCs respond. Email support@mortapp.org.'
  redirect(`${path}?error=${encodeURIComponent(message)}`)
}

export async function createSupportTicket(formData: FormData) {
  const { supabase } = await requireUser()
  const parsed = validateSupportTicketCreate({
    subject: v(formData, 'subject'),
    message: v(formData, 'message'),
    category: v(formData, 'category'),
  })
  if ('error' in parsed) redirect(`/app/support?error=${encodeURIComponent(parsed.error)}`)

  const { data, error } = await supabase.rpc('create_support_conversation', {
    p_category: parsed.category,
    p_subject: parsed.subject,
    p_message: parsed.message,
    p_source: 'human_support',
    p_related_job_id: null,
    p_related_application_id: null,
    p_related_contract_id: null,
    p_related_dispute_id: null,
    p_client_request_id: randomUUID(),
  })
  if (error || !rpcSucceeded(data)) {
    supportUnavailable('/app/support', rpcFailureMessage(error, data, 'support schema or RPC is not available'))
  }
  const ticketId = data?.ticket?.id || data?.id
  revalidatePath('/app/support')
  if (ticketId) redirect(`/app/support/${ticketId}?message=${encodeURIComponent('Support ticket created.')}`)
  redirect('/app/support?message=' + encodeURIComponent('Support ticket created.'))
}

export async function replyToTicket(formData: FormData) {
  const { supabase } = await requireUser()
  const parsed = validateSupportReply({
    ticketId: v(formData, 'ticket_id'),
    message: v(formData, 'message'),
  })
  if ('error' in parsed) {
    redirect(`/app/support/${v(formData, 'ticket_id') || ''}?error=${encodeURIComponent(parsed.error)}`)
  }

  const { data, error } = await supabase.rpc('post_support_ticket_message', {
    p_ticket_id: parsed.ticketId,
    p_message: parsed.message,
    p_client_request_id: randomUUID(),
  })
  if (error || !rpcSucceeded(data)) {
    supportUnavailable(`/app/support/${parsed.ticketId}`, rpcFailureMessage(error, data, 'support reply RPC is not available'))
  }
  revalidatePath(`/app/support/${parsed.ticketId}`)
  redirect(`/app/support/${parsed.ticketId}?message=${encodeURIComponent('Reply sent.')}`)
}

export async function updateSupportTicketStatus(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateSupportStatusChange({
    ticketId: v(formData, 'ticket_id'),
    status: v(formData, 'status'),
    reason: v(formData, 'reason'),
  })
  if ('error' in parsed) redirect(`/app/admin?error=${encodeURIComponent(parsed.error)}`)

  const { data, error } = await supabase.rpc('support_staff_change_status', {
    p_ticket_id: parsed.ticketId,
    p_status: parsed.status,
    p_resolution_code: parsed.status === 'resolved' ? 'staff_resolved' : null,
    p_reason: parsed.reason,
  })
  if (error || !rpcSucceeded(data)) {
    redirect(`/app/admin?error=${encodeURIComponent(`Support status changes failed: ${rpcFailureMessage(error, data, 'staff support RPC unavailable')}`)}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent(`Support ticket marked ${parsed.status}.`)}`)
}
