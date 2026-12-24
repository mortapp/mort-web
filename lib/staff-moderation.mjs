const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const REPORT_STATUSES = ['reviewing', 'resolved', 'dismissed']
export const MESSAGE_MODERATION_STATUSES = ['approved', 'blocked', 'removed']
export const DISPUTE_DECISION_TYPES = [
  'recommend_payment',
  'recommend_partial_payment',
  'request_more_evidence',
  'no_platform_determination',
  'confirm_payment_received',
]
export const SUPPORT_TICKET_STATUSES = [
  'open',
  'waiting_on_user',
  'waiting_on_staff',
  'under_review',
  'resolved',
  'closed',
]
export const SUPPORT_CATEGORIES = [
  'account_sign_in',
  'verification',
  'job_application',
  'payment_compensation',
  'report_block',
  'privacy_deletion',
  'other',
]
export const PROOF_REVIEW_ACTIONS = ['approved', 'rejected', 'resubmission_requested']

export function isUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value)
}

function trimmed(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function validateReportStatusUpdate({ reportId, status, reason }) {
  if (!isUuid(reportId)) return { ok: false, error: 'Invalid report. Refresh the staff queue and try again.' }
  if (!REPORT_STATUSES.includes(status)) {
    return { ok: false, error: 'Choose reviewing, resolved, or dismissed.' }
  }
  const decisionReason = trimmed(reason)
  if (decisionReason.length < 10 || decisionReason.length > 500) {
    return { ok: false, error: 'Enter a decision reason between 10 and 500 characters.' }
  }
  return { ok: true, reportId, status, reason: decisionReason }
}

export function validateMessageModeration({ messageId, status, reason }) {
  if (!isUuid(messageId)) return { ok: false, error: 'Invalid message. Refresh the moderation queue and try again.' }
  if (!MESSAGE_MODERATION_STATUSES.includes(status)) {
    return { ok: false, error: 'Choose approve, keep blocked, or remove.' }
  }
  const decisionReason = trimmed(reason)
  if (decisionReason.length < 10 || decisionReason.length > 500) {
    return { ok: false, error: 'Enter a moderation reason between 10 and 500 characters.' }
  }
  return { ok: true, messageId, status, reason: decisionReason }
}

export function validateDisputeReview({ disputeId, decisionType, rationale, recommendedAmountCents }) {
  if (!isUuid(disputeId)) return { ok: false, error: 'Invalid dispute. Refresh the staff queue and try again.' }
  if (!DISPUTE_DECISION_TYPES.includes(decisionType)) {
    return { ok: false, error: 'Choose a supported dispute decision.' }
  }
  const decisionRationale = trimmed(rationale)
  if (decisionRationale.length < 20 || decisionRationale.length > 4000) {
    return { ok: false, error: 'Enter a dispute rationale between 20 and 4,000 characters.' }
  }
  let amount = null
  if (recommendedAmountCents != null && recommendedAmountCents !== '') {
    amount = Number(recommendedAmountCents)
    if (!Number.isInteger(amount) || amount < 0) {
      return { ok: false, error: 'Recommended amount must be a whole number of cents.' }
    }
  }
  if (decisionType === 'recommend_partial_payment' && amount == null) {
    return { ok: false, error: 'Enter a recommended partial amount in cents.' }
  }
  return {
    ok: true,
    disputeId,
    decisionType,
    rationale: decisionRationale,
    recommendedAmountCents: amount,
  }
}

export function validateSupportTicketCreate({ subject, message, category }) {
  const ticketSubject = trimmed(subject)
  const ticketMessage = trimmed(message)
  const ticketCategory = trimmed(category) || 'other'
  if (ticketSubject.length < 4 || ticketSubject.length > 120) {
    return { ok: false, error: 'Enter a subject between 4 and 120 characters.' }
  }
  if (ticketMessage.length < 10 || ticketMessage.length > 2000) {
    return { ok: false, error: 'Describe the issue in 10 to 2,000 characters.' }
  }
  if (!SUPPORT_CATEGORIES.includes(ticketCategory)) {
    return { ok: false, error: 'Choose a valid support category.' }
  }
  return { ok: true, subject: ticketSubject, message: ticketMessage, category: ticketCategory }
}

export function validateSupportReply({ ticketId, message }) {
  if (!isUuid(ticketId)) return { ok: false, error: 'Invalid support ticket.' }
  const reply = trimmed(message)
  if (reply.length < 2 || reply.length > 4000) {
    return { ok: false, error: 'Enter a reply between 2 and 4,000 characters.' }
  }
  return { ok: true, ticketId, message: reply }
}

export function validateJobReview({ jobId, approve, reason }) {
  if (!isUuid(jobId)) return { ok: false, error: 'Invalid job. Refresh the staff queue and try again.' }
  if (approve !== true && approve !== false) return { ok: false, error: 'Choose approve or reject for this job.' }
  const decisionReason = trimmed(reason)
  if (decisionReason.length < 3 || decisionReason.length > 500) {
    return { ok: false, error: 'Enter a job-review reason between 3 and 500 characters.' }
  }
  return { ok: true, jobId, approve, reason: decisionReason }
}

export function validateAccountRestore({ userId, reason }) {
  if (!isUuid(userId)) return { ok: false, error: 'Invalid account. Refresh the user directory and try again.' }
  const decisionReason = trimmed(reason)
  if (decisionReason.length < 10 || decisionReason.length > 500) {
    return { ok: false, error: 'Enter a restoration reason between 10 and 500 characters.' }
  }
  return { ok: true, userId, reason: decisionReason }
}

export function validateProofReview({ proofId, action, note }) {
  if (!isUuid(proofId)) return { ok: false, error: 'Invalid proof record.' }
  if (!PROOF_REVIEW_ACTIONS.includes(action)) {
    return { ok: false, error: 'Choose approved, rejected, or resubmission requested for this proof.' }
  }
  const reviewNote = trimmed(note)
  if (reviewNote.length > 500) return { ok: false, error: 'Proof review note must be 500 characters or fewer.' }
  if (action !== 'approved' && reviewNote.length < 10) {
    return { ok: false, error: 'Enter a review note of at least 10 characters.' }
  }
  return { ok: true, proofId, action, note: reviewNote || null }
}

export function validateSupportStatusChange({ ticketId, status, reason }) {
  if (!isUuid(ticketId)) return { ok: false, error: 'Invalid support ticket.' }
  if (!SUPPORT_TICKET_STATUSES.includes(status)) {
    return { ok: false, error: 'Choose a supported support status.' }
  }
  const decisionReason = trimmed(reason)
  if ((status === 'resolved' || status === 'closed') && decisionReason.length < 8) {
    return { ok: false, error: 'Enter a closure reason of at least 8 characters.' }
  }
  if (decisionReason && (decisionReason.length < 3 || decisionReason.length > 500)) {
    return { ok: false, error: 'Status reason must be between 3 and 500 characters.' }
  }
  return { ok: true, ticketId, status, reason: decisionReason || null }
}

export function rpcFailureMessage(error, data, fallback) {
  if (error?.message) return error.message
  if (data && typeof data === 'object') {
    return data.message || data.code || fallback
  }
  return fallback
}

export function rpcSucceeded(data) {
  if (data == null) return false
  if (typeof data === 'object' && 'ok' in data) return data.ok === true
  return true
}
