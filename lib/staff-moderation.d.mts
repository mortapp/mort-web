export const REPORT_STATUSES: string[]
export const MESSAGE_MODERATION_STATUSES: string[]
export const DISPUTE_DECISION_TYPES: string[]
export const SUPPORT_TICKET_STATUSES: string[]

export function isUuid(value: unknown): boolean

export function validateReportStatusUpdate(input: {
  reportId?: string | null
  status?: string | null
  reason?: string | null
}): { ok: true; reportId: string; status: string; reason: string } | { ok: false; error: string }

export function validateMessageModeration(input: {
  messageId?: string | null
  status?: string | null
  reason?: string | null
}): { ok: true; messageId: string; status: string; reason: string } | { ok: false; error: string }

export function validateDisputeReview(input: {
  disputeId?: string | null
  decisionType?: string | null
  rationale?: string | null
  recommendedAmountCents?: string | number | null
}): {
  ok: true
  disputeId: string
  decisionType: string
  rationale: string
  recommendedAmountCents: number | null
} | { ok: false; error: string }

export function validateSupportTicketCreate(input: {
  subject?: string | null
  message?: string | null
  category?: string | null
}): { ok: true; subject: string; message: string; category: string } | { ok: false; error: string }

export function validateSupportReply(input: {
  ticketId?: string | null
  message?: string | null
}): { ok: true; ticketId: string; message: string } | { ok: false; error: string }

export function validateJobReview(input: {
  jobId?: string | null
  approve?: boolean | null
  reason?: string | null
}): { ok: true; jobId: string; approve: boolean; reason: string } | { ok: false; error: string }

export function validateAccountRestore(input: {
  userId?: string | null
  reason?: string | null
}): { ok: true; userId: string; reason: string } | { ok: false; error: string }

export function validateProofReview(input: {
  proofId?: string | null
  action?: string | null
  note?: string | null
}): { ok: true; proofId: string; action: 'approved' | 'rejected' | 'resubmission_requested'; note: string | null } | { ok: false; error: string }

export function validateSupportStatusChange(input: {
  ticketId?: string | null
  status?: string | null
  reason?: string | null
}): { ok: true; ticketId: string; status: string; reason: string | null } | { ok: false; error: string }

export function rpcFailureMessage(error: { message?: string } | null | undefined, data: unknown, fallback: string): string
export function rpcSucceeded(data: unknown): boolean
