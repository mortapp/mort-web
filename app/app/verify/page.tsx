import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { acceptGuardianInvite, createGuardianInvite, uploadVerificationEvidence } from './actions'
import { unlinkGuardian } from '../guardian/actions'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { VerificationUploader } from '@/components/verification-uploader'
import { VerificationCaseReceipt } from '@/components/verification-case-receipt'
export const dynamic = 'force-dynamic'

export default async function Verify({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const { supabase, user, profile } = await requireUser()
  const sp = await searchParams
  const [{ data: verification, error: verificationError }, casesV2, guardianLinksResult] = await Promise.all([
    supabase.rpc('get_my_verification_requirements_v1'),
    supabase.rpc('list_my_verification_cases_v2'),
    profile?.role === 'teen'
      ? supabase.from('guardian_links').select('id, status').eq('teen_user_id', user.id).eq('status', 'active')
      : Promise.resolve({ data: [] as { id: string; status: string }[], error: null }),
  ])
  const missingV2 = casesV2.error?.code === 'PGRST202' || /could not find the function public\.list_my_verification_cases_v2/i.test(casesV2.error?.message || '')
  const { data: cases, error: casesError } = missingV2
    ? await supabase.rpc('list_my_verification_cases_v1')
    : casesV2
  const guardianLinks = guardianLinksResult.data

  const isTeen = profile?.role === 'teen'
  const evidenceType = isTeen ? 'school_id' : 'identity'
  const casesLoaded = !casesError && Array.isArray(cases)
  const hasPendingCase = !casesError && Array.isArray(cases) && cases.some((c: any) => ['pending', 'needs_review'].includes(c?.status))
  const canSubmitEvidence = !verificationError && verification?.ok === true && casesLoaded && !hasPendingCase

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

        {profile?.role === 'teen' && (
          <div className="card">
            <h3>Connected guardians</h3>
            {!guardianLinks?.length ? (
              <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>No active guardian connection. Guardian Mode is optional.</p>
            ) : (
              guardianLinks.map((link) => (
                <form key={link.id} style={{ marginTop: 12 }}>
                  <input type="hidden" name="link_id" value={link.id} />
                  <p style={{ fontSize: 13 }}>An active guardian connection is in place. Either person can end it.</p>
                  <SubmitButton formAction={unlinkGuardian} variant="ghost" size="sm" pendingLabel="Unlinking…">Unlink guardian</SubmitButton>
                </form>
              ))
            )}
          </div>
        )}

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
