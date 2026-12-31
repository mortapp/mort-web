import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import {
  validateDisputeReview,
  validateMessageModeration,
  validateReportStatusUpdate,
  validateSupportReply,
  validateSupportStatusChange,
  validateSupportTicketCreate,
  validateJobReview,
  validateAccountRestore,
  validateProofReview,
} from '../lib/staff-moderation.mjs'

const adminActions = readFileSync(new URL('../app/app/admin/actions.ts', import.meta.url), 'utf8')
const adminPage = readFileSync(new URL('../app/app/admin/page.tsx', import.meta.url), 'utf8')
const supportActions = readFileSync(new URL('../app/app/support/actions.ts', import.meta.url), 'utf8')
const supportPage = readFileSync(new URL('../app/app/support/page.tsx', import.meta.url), 'utf8')
const supportDetail = readFileSync(new URL('../app/app/support/[id]/page.tsx', import.meta.url), 'utf8')

const REPORT_ID = '11111111-1111-4111-8111-111111111111'

test('report status validation is fail-closed', () => {
  assert.equal(validateReportStatusUpdate({ reportId: 'nope', status: 'resolved', reason: 'Reviewed the safety report fully.' }).ok, false)
  assert.equal(validateReportStatusUpdate({ reportId: REPORT_ID, status: 'open', reason: 'Reviewed the safety report fully.' }).ok, false)
  assert.equal(validateReportStatusUpdate({ reportId: REPORT_ID, status: 'resolved', reason: 'short' }).ok, false)
  assert.equal(validateReportStatusUpdate({ reportId: REPORT_ID, status: 'resolved', reason: 'Reviewed the safety report fully.' }).ok, true)
})

test('message moderation and dispute review require real identifiers and reasons', () => {
  assert.equal(validateMessageModeration({ messageId: REPORT_ID, status: 'removed', reason: 'Removed after staff review.' }).ok, true)
  assert.equal(validateMessageModeration({ messageId: REPORT_ID, status: 'deleted', reason: 'Removed after staff review.' }).ok, false)
  assert.equal(validateDisputeReview({ disputeId: REPORT_ID, decisionType: 'recommend_payment', rationale: 'too short' }).ok, false)
  assert.equal(validateDisputeReview({
    disputeId: REPORT_ID,
    decisionType: 'recommend_partial_payment',
    rationale: 'Partial payment is recommended after reviewing the submitted evidence.',
  }).ok, false)
  assert.equal(validateDisputeReview({
    disputeId: REPORT_ID,
    decisionType: 'recommend_partial_payment',
    rationale: 'Partial payment is recommended after reviewing the submitted evidence.',
    recommendedAmountCents: 1500,
  }).ok, true)
})

test('support ticket validation rejects empty or oversized input', () => {
  assert.equal(validateSupportTicketCreate({ subject: 'Hi', message: 'Need help with my account please.', category: 'account' }).ok, false)
  assert.equal(validateSupportTicketCreate({ subject: 'Account help', message: 'Need help with my account please.', category: 'account_sign_in' }).ok, true)
  assert.equal(validateSupportReply({ ticketId: REPORT_ID, message: 'x' }).ok, false)
  assert.equal(validateSupportStatusChange({ ticketId: REPORT_ID, status: 'pending', reason: 'Waiting on staff review.' }).ok, false)
  assert.equal(validateSupportStatusChange({ ticketId: REPORT_ID, status: 'resolved', reason: 'Done' }).ok, false)
  assert.equal(validateSupportStatusChange({ ticketId: REPORT_ID, status: 'resolved', reason: 'Resolved after staff review.' }).ok, true)
})

test('job review, account restore, and proof review validation is fail-closed', () => {
  assert.equal(validateJobReview({ jobId: 'nope', approve: true, reason: 'Looks safe' }).ok, false)
  assert.equal(validateJobReview({ jobId: REPORT_ID, approve: true, reason: 'Looks safe for teens.' }).ok, true)
  assert.equal(validateAccountRestore({ userId: REPORT_ID, reason: 'short' }).ok, false)
  assert.equal(validateAccountRestore({ userId: REPORT_ID, reason: 'Restored after staff review of the appeal.' }).ok, true)
  assert.equal(validateProofReview({ proofId: REPORT_ID, action: 'rejected', note: 'x' }).ok, false)
  assert.equal(validateProofReview({ proofId: REPORT_ID, action: 'approve', note: '' }).ok, false)
  assert.equal(validateProofReview({ proofId: REPORT_ID, action: 'approved', note: '' }).ok, true)
  assert.equal(validateProofReview({ proofId: REPORT_ID, action: 'rejected', note: 'Photo does not show the completed work.' }).ok, true)
})

test('staff actions call the real backend RPCs and fail closed', () => {
  assert.match(adminActions, /admin_update_report_status/)
  assert.match(adminActions, /mort_moderate_message/)
  assert.match(adminActions, /review_payment_dispute/)
  assert.match(adminActions, /support_staff_change_status/)
  assert.match(adminActions, /mort_review_job/)
  assert.match(adminActions, /admin_set_account_status_v2/)
  assert.match(adminActions, /review_application_proof/)
  assert.match(adminActions, /requireRole\(\['admin'\]\)/)
  assert.match(adminPage, /updateReportStatus/)
  assert.match(adminPage, /moderateMessage/)
  assert.match(adminPage, /reviewPaymentDispute/)
  assert.match(adminPage, /list_message_moderation_queue/)
  assert.match(adminPage, /support_staff_list_queue/)
  assert.doesNotMatch(adminPage, /from\('support_tickets'\)/)
  assert.doesNotMatch(adminPage, /from\('support_ticket_messages'\)/)
})

test('support pages use RPCs and keep email fallback without querying missing tables', () => {
  assert.match(supportActions, /create_support_conversation/)
  assert.match(supportActions, /post_support_ticket_message/)
  assert.match(supportPage, /list_my_support_tickets/)
  assert.match(supportDetail, /get_my_support_ticket_thread/)
  for (const source of [supportPage, supportDetail, adminPage]) {
    assert.doesNotMatch(source, /from\('support_tickets'\)/)
    assert.doesNotMatch(source, /from\('support_ticket_messages'\)/)
  }
  assert.match(supportPage, /support@mortapp\.org/)
  assert.match(supportDetail, /support@mortapp\.org/)
})
