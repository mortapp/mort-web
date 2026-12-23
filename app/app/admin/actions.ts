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

export async function updateReportStatus(formData: FormData) {
  const { supabase } = await requireRole(['admin'])
  if (process.env.MORT_ADMIN_REPORT_REVIEW_ENABLED !== 'true') {
    fail('Report-review controls are disabled until the audited database migration is deployed and approved.')
  }
  const reportId = v(formData, 'report_id') || ''
  const status = v(formData, 'status') || ''
  const severity = v(formData, 'severity') || ''
  const reason = v(formData, 'reason') || ''

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reportId)) {
    fail('Invalid report. Refresh the queue and try again.')
  }
  if (!['open', 'triaged', 'investigating', 'resolved', 'dismissed'].includes(status)) {
    fail('Choose a valid report status.')
  }
  if (!['low', 'normal', 'high', 'critical'].includes(severity)) {
    fail('Choose a valid report severity.')
  }
  if (reason.length < 10 || reason.length > 1000) {
    fail('Enter an audit reason between 10 and 1,000 characters.')
  }

  const { data, error } = await supabase.rpc('admin_update_safety_report_v1', {
    p_report_id: reportId,
    p_status: status,
    p_severity: severity,
    p_reason: reason,
  })

  if (error) {
    if (error.code === 'PGRST202') {
      fail('The audited report-review backend is not deployed yet. No report changes were made.')
    }
    fail('Report review failed. Refresh the queue and try again.')
  }
  if (data?.ok !== true || String(data.report_id).toLowerCase() !== reportId.toLowerCase()) {
    const messages: Record<string, string> = {
      staff_required: 'Active staff access is required to update reports.',
      invalid_status: 'Choose a valid report status.',
      invalid_severity: 'Choose a valid report severity.',
      audit_reason_invalid: 'Enter an audit reason between 10 and 1,000 characters.',
      report_not_found: 'This report no longer exists. Refresh the queue.',
    }
    fail(messages[data?.code] || 'Report review failed. No report changes were confirmed.')
  }

  redirect('/app/admin?message=' + encodeURIComponent(
    data.unchanged
      ? 'Report already had those values.'
      : 'Report updated and recorded in the staff audit log.',
  ))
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
