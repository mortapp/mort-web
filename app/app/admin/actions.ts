'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth'
import {
  rpcFailureMessage,
  rpcSucceeded,
  validateDisputeReview,
  validateMessageModeration,
  validateReportStatusUpdate,
  validateJobReview,
  validateAccountRestore,
  validateProofReview,
  validateSupportStatusChange,
} from '@/lib/staff-moderation.mjs'

function v(fd: FormData, k: string) {
  const x = fd.get(k)
  return x == null ? null : String(x).trim()
}

function fail(message: string): never {
  redirect(`/app/admin?error=${encodeURIComponent(message)}`)
}

const VERIFICATION_OUTCOMES: Record<string, string> = {
  verified: 'Verification approved.',
  rejected: 'Verification rejected.',
  needs_review: 'Marked as needs more review.',
}

export async function reviewVerificationCase(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const caseId = v(formData, 'case_id')
  const status = v(formData, 'status') || ''
  const note = v(formData, 'note')
  const applicantMessage = v(formData, 'applicant_message')

  if (!caseId) fail('Missing verification case id.')
  if (!(status in VERIFICATION_OUTCOMES)) fail('Invalid verification outcome.')
  if (note && note.length > 500) fail('Internal reviewer note must be 500 characters or fewer.')
  if (applicantMessage && applicantMessage.length > 500) fail('Applicant message must be 500 characters or fewer.')
  if (status === 'rejected' && (!applicantMessage || applicantMessage.length < 3)) {
    fail('Add a clear message for the applicant before rejecting this submission.')
  }

  // Staff decisions go through the guarded database function. It records a
  // case-bound document attestation for approvals, then the existing review
  // RPC enforces provider evidence, age, consistency, expiry, and audit checks.
  const { data: reviewResult, error } = await supabase.rpc('mort_review_verification_case_v2', {
    p_case_id: caseId,
    p_status: status,
    p_note: note || null,
    p_expires_at: null,
    p_applicant_message: applicantMessage || null,
  })

  if (error) fail(`Verification review failed: ${error.message}`)
  if (String(reviewResult).toLowerCase() !== caseId.toLowerCase()) {
    fail('Verification review returned an unexpected result. Refresh the queue and try again.')
  }
  redirect('/app/admin?message=' + encodeURIComponent(VERIFICATION_OUTCOMES[status]))
}

export async function reviewJobSafety(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const jobId = v(formData, 'job_id') || ''
  const decision = v(formData, 'decision') || ''
  const reason = v(formData, 'reason')
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) fail('Missing job.')
  if (decision !== 'approve' && decision !== 'reject') fail('Choose approve or reject.')
  if (decision === 'reject' && (!reason || reason.length < 3)) fail('Enter a rejection reason.')

  const { error } = await supabase.rpc('mort_review_job', {
    p_job_id: jobId,
    p_approve: decision === 'approve',
    p_reason: reason || null,
  })
  if (error) fail(`Job review failed: ${error.message}`)
  redirect(`/app/admin?message=${encodeURIComponent(decision === 'approve' ? 'Job approved for the marketplace.' : 'Job rejected.')}`)
}

export async function updateReportStatus(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateReportStatusUpdate({
    reportId: v(formData, 'report_id'),
    status: v(formData, 'status'),
    reason: v(formData, 'reason'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('admin_update_report_status', {
    p_report_id: parsed.reportId,
    p_status: parsed.status,
    p_reason: parsed.reason,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Report status was not updated: ${rpcFailureMessage(error, data, 'The staff report-review RPC rejected this action.')}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent(`Report marked ${parsed.status}.`)}`)
}

export async function moderateMessage(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateMessageModeration({
    messageId: v(formData, 'message_id'),
    status: v(formData, 'status'),
    reason: v(formData, 'reason'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('mort_moderate_message', {
    p_message_id: parsed.messageId,
    p_status: parsed.status,
    p_reason: parsed.reason,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Message moderation failed: ${rpcFailureMessage(error, data, 'The staff moderation RPC rejected this action.')}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent(`Message marked ${parsed.status}.`)}`)
}

export async function reviewPaymentDispute(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateDisputeReview({
    disputeId: v(formData, 'dispute_id'),
    decisionType: v(formData, 'decision_type'),
    rationale: v(formData, 'rationale'),
    recommendedAmountCents: v(formData, 'recommended_amount_cents'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('review_payment_dispute', {
    p_dispute_id: parsed.disputeId,
    p_decision_type: parsed.decisionType,
    p_rationale: parsed.rationale,
    p_recommended_amount_cents: parsed.recommendedAmountCents,
    p_restrict_poster: false,
    p_restriction_type: 'block_new_job_publication',
    p_restriction_expires_at: null,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Dispute review failed: ${rpcFailureMessage(error, data, 'The payment-dispute review RPC rejected this action.')}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent('Dispute decision recorded.')}`)
}

export async function updateSupportTicketStatus(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateSupportStatusChange({
    ticketId: v(formData, 'ticket_id'),
    status: v(formData, 'status'),
    reason: v(formData, 'reason'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('support_staff_change_status', {
    p_ticket_id: parsed.ticketId,
    p_status: parsed.status,
    p_resolution_code: parsed.status === 'resolved' ? 'staff_resolved' : null,
    p_reason: parsed.reason,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Support status was not updated: ${rpcFailureMessage(error, data, 'The staff support RPC is unavailable.')}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent(`Support ticket marked ${parsed.status}.`)}`)
}

export async function replyToSupportTicket(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const ticketId = v(formData, 'ticket_id') || ''
  const message = v(formData, 'message') || ''
  if (!ticketId) fail('Invalid support ticket.')
  if (message.length < 2 || message.length > 4000) fail('Enter a staff reply between 2 and 4,000 characters.')

  const { data, error } = await supabase.rpc('support_staff_post_reply', {
    p_ticket_id: ticketId,
    p_message: message,
    p_client_request_id: crypto.randomUUID(),
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Staff reply failed: ${rpcFailureMessage(error, data, 'The staff support reply RPC is unavailable.')}`)
  }
  revalidatePath('/app/admin')
  redirect('/app/admin?message=' + encodeURIComponent('Staff reply posted.'))
}

export async function reviewRoleRequest(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const requestId = v(formData, 'request_id') || ''
  const decision = v(formData, 'decision') || ''
  const reason = v(formData, 'review_note')

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    fail('Invalid activation request. Refresh the admin queue and try again.')
  }
  if (decision !== 'approve' && decision !== 'reject') {
    fail('Choose approve or reject for this activation request.')
  }
  if (reason && reason.length > 500) fail('Review note must be 500 characters or fewer.')
  if (decision === 'reject' && (!reason || reason.length < 3)) {
    fail('Enter a rejection reason of at least 3 characters.')
  }

  const { data, error } = await supabase.rpc('mort_review_role_request', {
    p_request_id: requestId,
    p_approve: decision === 'approve',
    p_reason: reason || null,
  })

  if (error) {
    if (error.message.toLowerCase().includes('pending role request not found')) {
      fail('This activation request is no longer pending. Refresh the admin queue and try again.')
    }
    fail(`Activation request review failed: ${error.message}`)
  }
  if (String(data).toLowerCase() !== requestId.toLowerCase()) {
    fail('Activation request review returned an unexpected result. Refresh the admin queue.')
  }

  const outcome = decision === 'approve' ? 'approved' : 'rejected'
  redirect(`/app/admin?message=${encodeURIComponent(`Activation request ${outcome}.`)}`)
}

export async function reviewJob(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateJobReview({
    jobId: v(formData, 'job_id'),
    approve: v(formData, 'decision') === 'approve' ? true : v(formData, 'decision') === 'reject' ? false : null,
    reason: v(formData, 'reason'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('mort_review_job', {
    p_job_id: parsed.jobId,
    p_approve: parsed.approve,
    p_reason: parsed.reason,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Job review failed: ${rpcFailureMessage(error, data, 'The staff job-review RPC rejected this action.')}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent(parsed.approve ? 'Job approved.' : 'Job rejected.')}`)
}

export async function restoreAccountStatus(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateAccountRestore({
    userId: v(formData, 'user_id'),
    reason: v(formData, 'reason'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('admin_set_account_status_v2', {
    p_user_id: parsed.userId,
    p_status: 'active',
    p_reason_code: 'safety_report_related',
    p_reason: parsed.reason,
    p_expires_at: null,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Account restoration failed: ${rpcFailureMessage(error, data, 'The account-status RPC rejected this action.')}`)
  }
  revalidatePath('/app/admin')
  redirect('/app/admin?message=' + encodeURIComponent('Account restored to active.'))
}

export async function staffReviewProof(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  const parsed = validateProofReview({
    proofId: v(formData, 'proof_id'),
    action: v(formData, 'action'),
    note: v(formData, 'note'),
  })
  if ('error' in parsed) fail(parsed.error)

  const { data, error } = await supabase.rpc('review_application_proof', {
    p_proof_id: parsed.proofId,
    p_action: parsed.action,
    p_note: parsed.note,
  })
  if (error || !rpcSucceeded(data)) {
    fail(`Proof review failed: ${rpcFailureMessage(error, data, 'The proof-review RPC rejected this action.')}`)
  }
  revalidatePath('/app/admin')
  redirect(`/app/admin?message=${encodeURIComponent(`Proof marked ${parsed.action}.`)}`)
}
