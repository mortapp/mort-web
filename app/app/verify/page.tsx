import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { acceptGuardianInvite, createGuardianInvite, uploadVerificationEvidence } from './actions'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { VerificationUploader } from '@/components/verification-uploader'
import { VerificationCaseReceipt } from '@/components/verification-case-receipt'
export const dynamic = 'force-dynamic'

export default async function Verify({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const { supabase, user, profile } = await requireUser()
  const sp = await searchParams
  const [{ data: verification, error: verificationError }, { data: cases, error: casesError }] = await Promise.all([
    supabase.rpc('get_my_verification_requirements_v1'),
    supabase.rpc('list_my_verification_cases_v2'),
  ])

  const isTeen = profile?.role === 'teen'
  const evidenceType = isTeen ? 'school_id' : 'identity'
  const casesLoaded = !casesError && Array.isArray(cases)
  const hasPendingCase = !casesError && Array.isArray(cases) && cases.some((c: any) => ['pending', 'needs_review'].includes(c?.status))
  // Public document collection stays closed until legal, retention, provider and reviewer readiness are approved.
  // This is a server-only allow switch; it is deliberately not NEXT_PUBLIC_*.
  const publicSubmissionsApproved = process.env.MORT_VERIFICATION_PUBLIC_SUBMISSIONS === 'approved'
  const canSubmitEvidence = publicSubmissionsApproved && !verificationError && verification?.ok === true && casesLoaded && !hasPendingCase

  return (
    <>
      <PageHeaderWithActions title="Verify MORT account" eyebrow="Trust gate">
        <p>Current role: <span style={{textTransform:'capitalize',fontWeight:600}}>{profile?.role || 'none'}</span> · status <Status value={profile?.verification_status} /></p>
      </PageHeaderWithActions>
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />
      {(verificationError || casesError || verification?.ok !== true || !casesLoaded) && (
        <div className="warning-box" role="alert" style={{ marginBottom: 16 }}>
          Verification status could not be loaded. Refresh before submitting evidence.
        </div>
      )}

      {!publicSubmissionsApproved && (
        <div className="warning-box" role="status" style={{ marginBottom: 16 }}>
          Identity verification is not accepting public submissions yet. Do not upload an ID or personal document. MORT is completing provider, privacy, retention and trained-reviewer readiness checks.
        </div>
      )}

      <div className="grid two">
        <VerificationUploader
          action={uploadVerificationEvidence}
          verificationType={evidenceType}
          isAdult={!isTeen}
          canSubmitEvidence={canSubmitEvidence}
          hasPendingCase={hasPendingCase}
        />

        <section className="card" aria-labelledby="verification-receipts-title">
          <div className="card-icon-tile blue">📄</div>
          <h2 id="verification-receipts-title">Your verification status</h2>
          <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>Each submission has its own private receipt. Your ID image is not shown here.</p>
          {casesLoaded && cases.length > 0 ? (
            <div style={{ marginTop: 12 }}>
              {cases.map((c: any) => <VerificationCaseReceipt key={c.id} verificationCase={c} />)}
            </div>
          ) : casesLoaded ? (
            <p className="muted" style={{marginTop:12}}>No verification submissions yet. A receipt will appear here after you submit evidence.</p>
          ) : null}
          <div className="info-box" role="note" style={{ marginTop: 14, fontSize: 12 }}>
            Evidence is stored privately and can be accessed only by your account and authorized MORT reviewers. It is not shown on your public profile. A verification result is a document-review status, not a safety guarantee or a standalone determination of age.
          </div>
          {isTeen && <p className="muted" style={{ marginTop: 10, fontSize: 12 }}>A school ID or school email does not prove age by itself.</p>}
          {verification?.ok === true && <p className="muted" style={{marginTop:12}}>{verification.identity_evidence_rule}</p>}
        </section>

        <div className="card">
          <div className="card-icon-tile">🛡️</div>
          <h3>Guardian invite code</h3>
          <p style={{fontSize:13,marginBottom:12}}>Teens: create a one-time code for your parent or guardian. Copy it from the success message right after creation — the live backend stores only a hashed version after that.</p>
          <form action={createGuardianInvite} className="form">
            <label>Guardian email (optional)<input name="invite_email" type="email" placeholder="guardian@example.com" /></label>
            <SubmitButton pendingLabel="Creating…">Create invite code</SubmitButton>
          </form>
        </div>

        <form action={acceptGuardianInvite} className="card form">
          <div className="card-icon-tile blue">🔗</div>
          <h3>Guardian accepts invite</h3>
          <label>Invite code<input name="invite_code" required placeholder="ABC123" style={{textTransform:'uppercase'}} /></label>
          <SubmitButton pendingLabel="Connecting…">Connect as guardian</SubmitButton>
        </form>
      </div>
    </>
  )
}
