'use server'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth'

function v(fd: FormData, k: string) {
  const x = fd.get(k)
  return x == null ? null : String(x).trim()
}

function fail(message: string) {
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
  await requireRole(['admin'])
  fail('Report status changes are unavailable: the production backend does not expose a staff report-review RPC yet.')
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
