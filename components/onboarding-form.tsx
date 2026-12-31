'use client'

import { useState, type MouseEvent } from 'react'

import {
  completeOnboarding,
  saveOnboardingAccount,
  saveOnboardingSafety,
  saveOnboardingWork,
} from '@/app/app/actions'
import { MortSocialLinks } from '@/components/mort-social-links'
import { SubmitButton } from '@/components/submit-button'
import { calculateAgeFromDateOfBirth } from '@/lib/age'
import { PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE } from '@/lib/school-email.mjs'

const PERSONAL_EMAIL_NOTICE = PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE

type Requirement = {
  document_key: string
  title: string
  required: boolean
  version_id: string
  version_label: string
  content_hash: string
  requires_electronic_signature: boolean
  acceptance_id: string | null
  language_code?: string
}

interface Props {
  profile: any
  step: string
  revision: string
  requirements: Requirement[]
  legalDocuments: Record<string, string>
  legalAvailable: boolean
  userEmail?: string
  isPersonalEmail?: boolean
}

const categories = ['Yard work', 'Pet care', 'Tutoring', 'Cleaning', 'Tech help', 'Errands']
const transport = [
  ['walking', 'Walking'],
  ['bicycle', 'Bicycle'],
  ['car', 'Car'],
  ['public_transit', 'Public transit'],
  ['rideshare', 'Rideshare'],
]

function selectAllRequiredAcknowledgements(event: MouseEvent<HTMLButtonElement>) {
  const acknowledgements = event.currentTarget.form?.querySelectorAll<HTMLInputElement>(
    'input[name="accepted_version_ids"][required], input[name="teen_summary_viewed"][required]'
  )
  acknowledgements?.forEach((acknowledgement) => {
    if (!acknowledgement.checked) acknowledgement.click()
  })
}

const stepOrder = ['account', 'work_preferences', 'safety_support', 'review']
const stepTitle: Record<string, string> = {
  account: 'Your account',
  work_preferences: 'Work preferences',
  safety_support: 'Safety and support',
  review: 'Review and finish',
}
const stepDescription: Record<string, string> = {
  account: 'MORT keeps your birth date for eligibility and shows your calculated age.',
  work_preferences: 'Only the work preferences for your account type appear here.',
  safety_support: 'Choose a notification preference and review available support.',
  review: 'Check your details and read any required current documents.',
}

export function OnboardingForm({
  profile,
  step,
  revision,
  requirements,
  legalDocuments,
  legalAvailable,
  userEmail = '',
  isPersonalEmail = false,
}: Props) {
  const [dateOfBirth, setDateOfBirth] = useState(profile?.date_of_birth || '')
  const [adultAccountType, setAdultAccountType] = useState(profile?.adult_account_type === 'business' ? 'business' : 'individual')
  const calculatedAge = calculateAgeFromDateOfBirth(dateOfBirth)
  const adultByDob = calculatedAge !== null && calculatedAge >= 18
  const personalMinor = isPersonalEmail && calculatedAge !== null && calculatedAge < 18
  const currentStep = stepOrder.includes(step) ? step : 'account'
  const currentStepIndex = stepOrder.indexOf(currentStep)
  const currentStepNumber = currentStepIndex + 1
  const progressPercentage = (currentStepNumber / stepOrder.length) * 100
  const outstanding = requirements.filter((item) => item.required && !item.acceptance_id)
  const needsSignature = outstanding.some((item) => item.requires_electronic_signature)
  const role = isPersonalEmail && profile?.role === 'teen' ? 'adult' : profile?.role

  return (
    <div className="onboarding-layout">
      <aside className="onboarding-sidebar" aria-label="Onboarding guide">
        <section className="card onboarding-guide" aria-labelledby="onboarding-guide-title">
          <p className="eyebrow">YOUR SETUP</p>
          <h2 id="onboarding-guide-title">One step at a time.</h2>
          <p className="onboarding-guide-copy">See what is ahead and where you are now.</p>
          <ol className="onboarding-steps" aria-label="Onboarding steps">
            {stepOrder.map((stepName, index) => {
              const isCurrent = index === currentStepIndex
              const isComplete = index < currentStepIndex
              return (
                <li
                  key={stepName}
                  className={`onboarding-step${isCurrent ? ' current' : ''}${isComplete ? ' complete' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span className="onboarding-step-marker" aria-hidden="true">{isComplete ? '✓' : index + 1}</span>
                  <span className="onboarding-step-copy">
                    <strong>{stepTitle[stepName]}</strong>
                    <span>{stepDescription[stepName]}</span>
                  </span>
                  <span className="onboarding-step-state">{isCurrent ? 'In progress' : isComplete ? 'Complete' : 'Up next'}</span>
                </li>
              )
            })}
          </ol>
        </section>
        <MortSocialLinks />
      </aside>

      <div className="onboarding-content">
        <section className="card onboarding-current-step" aria-labelledby="onboarding-current-title">
          <div className="onboarding-current-meta">
            <p className="eyebrow">STEP {currentStepNumber} OF {stepOrder.length}</p>
            <span>In progress</span>
          </div>
          <h2 id="onboarding-current-title" tabIndex={-1}>{stepTitle[currentStep]}</h2>
          <p className="onboarding-current-description">{stepDescription[currentStep]}</p>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercentage}
            aria-valuetext={`Step ${currentStepNumber} of ${stepOrder.length}: ${stepTitle[currentStep]}`}
          >
            <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
          </div>
        </section>

      {currentStep === 'account' && (
        <form action={saveOnboardingAccount} className="form">
          <div className="card">
            <h3>Account details</h3>
            <p>Your date of birth determines your account type. Adult and Guardian options appear only when your calculated age is 18 or older. MORT uses your birth date for eligibility; the exact date is not shown on job listings. It cannot be changed through profile settings after it is saved.</p>
            <div className="grid two">
              <label>Display name
                <input name="display_name" defaultValue={profile?.display_name || ''} minLength={2} maxLength={80} required />
              </label>
              <label>Username
                <input name="username" defaultValue={profile?.username || ''} minLength={3} maxLength={24} pattern="[a-z0-9_]+" autoCapitalize="none" required />
              </label>
              <label>Date of birth
                <input type="date" name="dob" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} required />
                <span className="field-hint" aria-live="polite">{calculatedAge === null ? 'Your age will appear here.' : `Your calculated age: ${calculatedAge}`}</span>
              </label>
              {adultByDob && (
                <>
                  <label>Adult account type
                    <select name="role" defaultValue={role === 'guardian' ? 'guardian' : 'adult'} required>
                      <option value="adult">Post or hire as an adult or business</option>
                      <option value="guardian">Supervise as a guardian</option>
                    </select>
                  </label>
                  <label>Account profile
                    <select
                      name="adult_account_type"
                      value={adultAccountType}
                      onChange={(event) => setAdultAccountType(event.target.value)}
                    >
                      <option value="individual">Individual adult</option>
                      <option value="business">Local business</option>
                    </select>
                  </label>
                  {adultAccountType === 'business' && (
                    <label>Business name
                      <input name="business_name" defaultValue={profile?.business_name || ''} maxLength={100} placeholder="Your local business name" />
                    </label>
                  )}
                  <label>City
                    <input name="city" defaultValue={profile?.city || ''} autoComplete="address-level2" required />
                  </label>
                  <label>State
                    <input name="state" defaultValue={profile?.region || ''} maxLength={2} autoComplete="address-level1" required />
                  </label>
                </>
              )}
              {!adultByDob && !personalMinor && calculatedAge !== null && (
                <label>General area for teen matching (ZIP or city)
                  <input name="approximate_area" defaultValue={profile?.approximate_area || ''} maxLength={80} required />
                </label>
              )}
            </div>
            {isPersonalEmail && userEmail && (
              <p className="field-hint">
                {personalMinor
                  ? PERSONAL_EMAIL_NOTICE
                  : `Signed in with personal email (${userEmail}). Teen accounts require a school email, so this account is configured as an Adult / Business account.`}
              </p>
            )}
            <p className="muted">Teen accounts use a general area only and require a school email. Do not enter a street address or exact location. Guardian Mode is optional and does not automatically share teen account data.</p>
          </div>
          {!personalMinor && <SubmitButton size="lg" pendingLabel="Saving account…">Save account and continue</SubmitButton>}
        </form>
      )}

      {currentStep === 'work_preferences' && (
        <form action={saveOnboardingWork} className="form">
          <input type="hidden" name="revision" value={revision} />
          {role === 'teen' ? (
            <div className="card">
              <h3>What kind of work are you interested in?</h3>
              <div className="grid two">
                {categories.map((category) => (
                  <label key={category} className="choice">
                    <input type="checkbox" name="preferred_job_categories" value={category.toLowerCase()} defaultChecked={(profile?.preferred_job_categories || []).includes(category.toLowerCase())} />
                    {category}
                  </label>
                ))}
              </div>
              <label>When are you usually available?
                <textarea name="availability" defaultValue={profile?.availability || ''} maxLength={240} required placeholder="For example, weekday evenings and Saturday mornings" />
              </label>
              <h3>How can you usually get to a job?</h3>
              <div className="grid two">
                {transport.map(([value, label], index) => (
                  <label key={value} className="choice">
                    <input type="checkbox" name="transportation_methods" value={value} defaultChecked={(profile?.transportation_methods || []).includes(value)} />
                    {label}
                  </label>
                ))}
              </div>
              <p className="muted">These are matching preferences, not a guarantee of transportation or job availability.</p>
            </div>
          ) : (
            <div className="card">
              <h3>No additional work preferences are required</h3>
              <p>Adults provide job details when posting. Guardians do not need teen work preferences. Job publishing remains subject to separate verification and release controls.</p>
            </div>
          )}
          <SubmitButton size="lg" pendingLabel="Saving preferences…">Save work preferences</SubmitButton>
        </form>
      )}

      {currentStep === 'safety_support' && (
        <form action={saveOnboardingSafety} className="form">
          <input type="hidden" name="revision" value={revision} />
          <div className="card">
            <h3>Safety stays available</h3>
            <p>Reporting, blocking, Safety Ping, and core safety tools are not premium requirements.</p>
            {role === 'teen' && (
              <div className="notice">
                <strong>Guardian Mode is optional.</strong>
                <p>You can choose to skip it now. This does not create a guardian connection or give anyone access to your account. A specific job may have separate safety requirements.</p>
                <p>For this setup, Guardian Mode will remain skipped unless you choose to connect someone later through the dedicated Guardian flow.</p>
              </div>
            )}
            <label>Notification preference
              <select name="notification_intent" defaultValue="ask_later">
                <option value="ask_later">Ask me later</option>
                <option value="preferred">I want safety and job notifications</option>
                <option value="not_preferred">Do not ask right now</option>
              </select>
            </label>
            <p className="muted">This records your preference only. Your device controls notification permission.</p>
          </div>
          <SubmitButton size="lg" pendingLabel="Saving safety preferences…">Save safety and support</SubmitButton>
        </form>
      )}

      {currentStep === 'review' && (
        <form action={completeOnboarding} className="form">
          <input type="hidden" name="revision" value={revision} />
          <div className="card">
            <h3>Review your setup</h3>
            <p>Account: {role === 'teen' ? 'Teen' : role === 'guardian' ? 'Guardian' : 'Adult'}</p>
            <p>Display name: {profile?.display_name || 'Not set'}</p>
            <p>Username: {profile?.username ? `@${profile.username}` : 'Not set'}</p>
            <p>General area: {role === 'teen' ? profile?.approximate_area || 'Not set' : [profile?.city, profile?.region].filter(Boolean).join(', ') || 'Not set'}</p>
          </div>
          <div className="card">
            <h3>Current published MORT documents</h3>
            {!legalAvailable ? (
              <div className="notice" role="alert">
                The legal acknowledgement service is not available for this pending account yet. Your account has not been activated. The production backend update is required before you can finish this step.
              </div>
            ) : outstanding.length === 0 ? (
              <p>All required current document versions are already recorded for this account.</p>
            ) : (
              <>
                <p>Read each required current version below and affirmatively acknowledge it. MORT records the exact published version and content hash.</p>
                {role === 'teen' && (
                  <section className="legal-document">
                    <h4>Teen plain-language summary</h4>
                    <p>Use MORT honestly and only consider work that is safe and age-appropriate. Protect private details and keep communication in MORT. MORT does not process or guarantee payment. Reports are reviewed and are not automatic findings. Verification signals have limits. Guardian Mode is optional unless a separate job-specific safety requirement applies.</p>
                    <label className="choice">
                      <input type="checkbox" name="teen_summary_viewed" value="true" required />
                      I reviewed the teen plain-language summary.
                    </label>
                  </section>
                )}
                {outstanding.map((item) => (
                  <section className="legal-document" key={item.version_id}>
                    <h4>{item.title}</h4>
                    <p className="muted">Version {item.version_label} · SHA-256 {item.content_hash}</p>
                    <details>
                      <summary>Read full document</summary>
                      <pre className="legal-content">{legalDocuments[item.version_id] || 'The published document text could not be loaded. Refresh before accepting.'}</pre>
                    </details>
                    <label className="choice">
                      <input type="checkbox" name="accepted_version_ids" value={item.version_id} required />
                      I have read and agree to this required document version.
                    </label>
                  </section>
                ))}
                {needsSignature && (
                  <label>Electronic signature
                    <input name="electronic_signature" minLength={3} maxLength={200} required placeholder="Type your full name" />
                  </label>
                )}
                <div className="legal-accept-controls">
                  <button type="button" className="btn ghost" onClick={selectAllRequiredAcknowledgements}>
                    Accept all required
                  </button>
                  <p className="muted">Selects the required acknowledgements only. Finish setup remains separate; enter an electronic signature yourself if required.</p>
                </div>
              </>
            )}
            <p className="muted">Browsing does not count as acceptance. Each required acknowledgement is an explicit action.</p>
          </div>
          {legalAvailable && (
            <SubmitButton size="lg" pendingLabel="Recording acknowledgements…">Finish setup</SubmitButton>
          )}
        </form>
      )}
      </div>
    </div>
  )
}
