import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireAuthenticatedUser } from '@/lib/auth'
import { PageHeaderWithActions } from '@/components/ui'
import { OnboardingForm } from '@/components/onboarding-form'
import { MortSocialLinks } from '@/components/mort-social-links'
import { Toast } from '@/components/toast'
import {
  isPersonalEmail,
  isTeenPath,
  PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE,
} from '@/lib/school-email.mjs'

export const dynamic = 'force-dynamic'

export default async function Onboarding({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const { supabase, user, profile } = await requireAuthenticatedUser()
  const sp = await searchParams

  if (profile?.role === 'admin') {
    return <div className="notice">Admin accounts are managed separately and do not use member onboarding.</div>
  }

  const personalEmail = isPersonalEmail(user?.email)
  if (personalEmail && sp?.next && isTeenPath(sp.next)) {
    redirect('/app/onboarding?next=%2Fapp%2Fadult&transferred=personal_email')
  }

  const transferredToAdult = personalEmail && (
    sp?.transferred === 'personal_email' ||
    profile?.role === 'teen' ||
    Boolean(sp?.next && isTeenPath(sp.next))
  )

  const [{ data: progress }, { data: legal }, { data: verification }] = await Promise.all([
    supabase.rpc('get_my_onboarding_progress_v2'),
    supabase.rpc('get_my_legal_requirements'),
    supabase.rpc('get_my_verification_requirements_v1'),
  ])

  const requirements = Array.isArray(legal?.requirements) ? legal.requirements : []
  const versionIds = requirements
    .map((item: any) => item.version_id)
    .filter((id: unknown): id is string => typeof id === 'string')

  let legalDocuments: Record<string, string> = {}
  if (versionIds.length > 0) {
    const { data: versions } = await supabase
      .from('legal_document_versions')
      .select('id,content_markdown')
      .in('id', versionIds)
      .eq('publication_status', 'published')

    legalDocuments = Object.fromEntries(
      (versions || []).map((version: any) => [version.id, String(version.content_markdown || '')])
    )
  }

  const completed = Boolean(profile?.onboarding_completed_at)
  const resumeStepByKey: Record<string, { number: number; title: string }> = {
    account: { number: 1, title: 'Your account' },
    work_preferences: { number: 2, title: 'Work preferences' },
    safety_support: { number: 3, title: 'Safety and support' },
    review: { number: 4, title: 'Review and finish' },
  }
  const resumeStep = resumeStepByKey[String(progress?.active_step || 'account')] || resumeStepByKey.account
  const isResumeNudge = !completed && progress?.ok === true && sp?.message === 'Finish setting up your MORT account to continue.'
  const roleHome: Record<string, string> = {
    teen: personalEmail ? '/app/adult' : '/app/teen/jobs',
    adult: '/app/adult',
    guardian: '/app/guardian',
  }
  const showMinorVerification = verification?.age_band === 'minor' && !personalEmail

  return (
    <>
      <PageHeaderWithActions
        title="Set up your MORT account"
        eyebrow="Onboarding"
        description="Four steps. Teen accounts require a school email; personal emails are automatically switched to an Adult / Business account."
      />
      <Toast message={isResumeNudge ? undefined : sp?.message} />
      {transferredToAdult && (
        <section className="adult-transfer-banner" role="alert" aria-labelledby="adult-transfer-title">
          <div className="adult-transfer-copy">
            <p className="eyebrow">AUTOMATIC ACCOUNT SWITCH · ADULT</p>
            <h2 id="adult-transfer-title">Switched to an Adult account</h2>
            <p>{PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE}</p>
            {user?.email && <p className="muted">Signed in as <strong>{user.email}</strong> (personal email)</p>}
          </div>
          <form action="/auth/signout" method="POST" className="adult-transfer-actions">
            <button type="submit" className="btn ghost">Sign out &amp; use school email</button>
          </form>
        </section>
      )}
      {isResumeNudge && (
        <section className="onboarding-resume" aria-labelledby="onboarding-resume-title">
          <span className="onboarding-resume-index" aria-hidden="true">0{resumeStep.number}<small>/04</small></span>
          <div className="onboarding-resume-copy">
            <p className="eyebrow">YOUR NEXT STEP</p>
            <h2 id="onboarding-resume-title">Continue your MORT setup.</h2>
            <p>Step {resumeStep.number} of 4: <strong>{resumeStep.title}</strong>. Complete onboarding first; marketplace access still follows account review.</p>
          </div>
          <Link href="#onboarding-current-title" className="btn primary">Continue setup</Link>
        </section>
      )}
      {verification?.ok === true && (
        <section className="card" aria-labelledby="verification-requirements-title">
          <h2 id="verification-requirements-title">Identity verification requirements</h2>
          {!verification.eligible ? (
            <div className="notice" role="alert">
              MORT is strictly for people age 13 and older. You must provide a valid date of birth showing you are at least 13 before continuing.
            </div>
          ) : showMinorVerification ? (
            <>
              <p><strong>Teen accounts (ages 13–17)</strong> require a verified school email address on an approved school domain.</p>
              <p>For identity review, provide a current school-issued photo ID when your school issues one. If your school does not issue a photo ID, MORT can accept official enrollment confirmation or direct verification from a school administrator.</p>
              <p className="muted">A school ID or school email does not prove age by itself. Submit your school evidence through account verification on the Verify page — MORT staff review each submission and update your status. Do not email identity documents to MORT support.</p>
              <div className="verification-requirements-cta">
                <Link href="/app/verify" className="btn primary">
                  {['pending', 'needs_review', 'approved', 'verified'].includes(String(profile?.verification_status || '').toLowerCase()) ? 'View verification status' : 'Upload school ID'}
                </Link>
                <span className="field-hint">Use your school ID, computer camera or files, or switch to your phone.</span>
              </div>
            </>
          ) : (
            <>
              <p><strong>Adult &amp; Business accounts (18+)</strong> require a valid, unexpired government-issued photo ID, such as a driver&apos;s license, state ID card, or passport.</p>
              <p className="muted">Submit a valid government-issued photo ID through account verification on the Verify page. MORT staff review each submission and update your status. Do not email identity documents to MORT support.</p>
              <div className="verification-requirements-cta">
                <Link href="/app/verify" className="btn primary">
                  {['pending', 'needs_review', 'approved', 'verified'].includes(String(profile?.verification_status || '').toLowerCase()) ? 'View verification status' : 'Upload your ID'}
                </Link>
                <span className="field-hint">Use your computer files or camera on the ID verification page.</span>
              </div>
            </>
          )}
        </section>
      )}
      {completed ? (
        <>
          <section className="card">
            <h2>Setup complete</h2>
            {profile?.account_status === 'active' ? (
              <>
                <p>Your onboarding is complete.</p>
                <Link href={roleHome[profile.role] || '/app'} className="btn primary">Continue to MORT</Link>
              </>
            ) : (
              <p>Your information and required acknowledgements are saved. Your account remains pending review. Completing onboarding does not by itself verify your account, and payments are not currently processed.</p>
            )}
          </section>
          <MortSocialLinks className="mort-social-card--standalone" />
        </>
      ) : (
        <>
          {progress?.ok !== true && (
            <div className="notice" role="status">
              MORT could not load the onboarding progress contract. Refresh the page. Your account data has not been changed.
            </div>
          )}
          <OnboardingForm
            profile={profile}
            step={progress?.active_step || 'account'}
            revision={progress?.revision || ''}
            requirements={requirements}
            legalDocuments={legalDocuments}
            legalAvailable={legal?.ok === true}
            userEmail={user?.email || ''}
            isPersonalEmail={personalEmail}
          />
        </>
      )}
    </>
  )
}
