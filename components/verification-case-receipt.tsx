import Link from 'next/link'
import styles from './verification-case-receipt.module.css'

export interface VerificationCaseReceiptData {
  id: string
  verification_type?: string | null
  status?: string | null
  submitted_at?: string | null
  reviewed_at?: string | null
  applicant_message?: string | null
}

const statusLabels: Record<string, string> = {
  pending: 'In review',
  needs_review: 'Additional review',
  verified: 'Verified',
  rejected: 'Needs an update',
  expired: 'Expired',
}

function evidenceLabel(type?: string | null) {
  if (type === 'school_id') return 'School ID / school evidence'
  if (type === 'identity') return 'Government ID'
  return 'Verification evidence'
}

function dateLabel(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

function milestones(status: string, submittedAt?: string | null, reviewedAt?: string | null) {
  const completed = ['verified', 'rejected', 'expired'].includes(status)
  const secondState = completed ? 'done' : 'current'
  const finalLabel = status === 'verified' ? 'Verified' : status === 'rejected' ? 'Next step' : status === 'expired' ? 'Renewal needed' : 'Decision'
  const finalState = status === 'verified' ? 'done' : status === 'rejected' || status === 'expired' ? 'current' : 'upcoming'
  return [
    { label: 'Evidence received', date: dateLabel(submittedAt), state: submittedAt ? 'done' : 'current' },
    { label: status === 'needs_review' ? 'Additional review' : 'Staff review', date: completed ? dateLabel(reviewedAt) : null, state: secondState },
    { label: finalLabel, date: completed ? dateLabel(reviewedAt) : null, state: finalState },
  ]
}

function defaultNextStep(status: string) {
  if (status === 'pending') return 'No action is needed right now. MORT staff will update this receipt when review is complete.'
  if (status === 'needs_review') return 'MORT staff are taking a closer look. Check this receipt for an update; submit new evidence only if MORT asks you to.'
  if (status === 'rejected') return 'This submission was not approved. Review the evidence instructions on this page, then contact Support if you are unsure what to change before submitting again.'
  if (status === 'expired') return 'This verification has expired. If you still need verification, use the secure uploader on this page to send current evidence.'
  if (status === 'verified') return 'Your document review is complete. Keep using MORT’s existing safety guidance; verification is not a guarantee of safety.'
  return 'Check this receipt for updates. Contact Support if you need help understanding the current status.'
}

export function VerificationCaseReceipt({ verificationCase }: { verificationCase: VerificationCaseReceiptData }) {
  const status = String(verificationCase.status || '').toLowerCase()
  const label = statusLabels[status] || (status ? status.replace(/_/g, ' ') : 'Status unavailable')
  const receivedDate = dateLabel(verificationCase.submitted_at)
  const reviewedDate = dateLabel(verificationCase.reviewed_at)
  const steps = milestones(status, verificationCase.submitted_at, verificationCase.reviewed_at)
  const applicantMessage = verificationCase.applicant_message?.trim()

  return (
    <article className={styles.receipt} aria-label={`${evidenceLabel(verificationCase.verification_type)} receipt`}>
      <div className={styles.header}>
        <div>
          <span className={styles.kicker}>Submission receipt</span>
          <h3 className={styles.title}>{evidenceLabel(verificationCase.verification_type)}</h3>
        </div>
        <span className={`${styles.status} ${styles[`status_${status}`] || ''}`}>
          <span className={styles.statusDot} aria-hidden="true" />{label}
        </span>
      </div>

      <dl className={styles.dates}>
        <div><dt>Submitted</dt><dd>{receivedDate || 'Date unavailable'}</dd></div>
        <div><dt>Reviewed</dt><dd>{reviewedDate || (['pending', 'needs_review'].includes(status) ? 'Not yet reviewed' : 'Not recorded')}</dd></div>
      </dl>

      <ol className={styles.timeline} aria-label="Verification progress">
        {steps.map((step, index) => (
          <li key={`${step.label}-${index}`} className={`${styles.step} ${styles[`step_${step.state}`]}`} aria-current={step.state === 'current' ? 'step' : undefined}>
            <span className={styles.marker} aria-hidden="true">{step.state === 'done' ? '✓' : index + 1}</span>
            <span className={styles.stepCopy}><strong>{step.label}</strong>{step.date && <time>{step.date}</time>}</span>
          </li>
        ))}
      </ol>

      <div className={styles.nextStep}>
        <strong>{applicantMessage ? 'A message from MORT' : status === 'rejected' || status === 'expired' ? 'What you can do next' : 'What happens next'}</strong>
        <p>{applicantMessage || defaultNextStep(status)}</p>
        {status === 'rejected' && <Link href="/app/support" className={styles.supportLink}>Contact Support <span aria-hidden="true">↗</span></Link>}
      </div>

      {verificationCase.verification_type === 'school_id' && (
        <p className={styles.schoolNote}>A school ID or school email does not prove age on its own.</p>
      )}
    </article>
  )
}
