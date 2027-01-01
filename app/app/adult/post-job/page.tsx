import { randomUUID } from 'node:crypto'
import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { postJob } from '../actions'
import { Toast } from '@/components/toast'
import { SubmitButton } from '@/components/submit-button'
import { CategoryPicker } from '@/components/category-picker'
export const dynamic = 'force-dynamic'

export default async function PostJob({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const { profile } = await requireRole(['adult','admin'])
  const sp = await searchParams
  const isApproved = profile?.role === 'adult' && (profile?.verification_status === 'approved' || profile?.verification_status === 'verified')

  return (
    <>
      <PageHeaderWithActions
        title="Post a job"
        eyebrow="Adult / business"
        description="Create a clear local listing. You can review the details before publishing."
      >
        <Status value={profile?.verification_status} />
        <Link href="/app/adult" className="btn ghost">Back to adult home</Link>
      </PageHeaderWithActions>

      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />

      {!isApproved && (
        <div className="warning-box post-job-verification" role="status">
          <div>
            <strong>Verification required before publishing</strong>
            <p>Adults must be verified by MORT admin before posting jobs or accepting teen workers.</p>
          </div>
          <Link href="/app/verify" className="btn">Continue verification</Link>
        </div>
      )}

      <div className="post-job-layout">
        <form action={postJob} className="card form post-job-form" aria-label="Create a job listing">
          <input type="hidden" name="client_request_id" value={randomUUID()} />

          <div className="post-job-form-heading">
            <div>
              <p className="eyebrow">NEW LISTING</p>
              <h2>Tell people what help you need</h2>
              <p>Clear details help applicants understand the task, timing, and pay.</p>
            </div>
            <span className="post-job-step">1 listing</span>
          </div>

          <fieldset className="post-job-section">
            <legend><span>01</span> Job details</legend>
            <p className="post-job-section-copy">Give the task a short, specific title and choose the closest category.</p>
            <label>
              Job title <span className="post-job-required">Required</span>
              <input name="title" required minLength={5} maxLength={90} placeholder="e.g. Help organize a small bookshelf" />
            </label>
            <div className="post-job-control">
              <span className="post-job-label">Category <span className="post-job-required">Required</span></span>
              <CategoryPicker name="category" defaultValue="pet_care" />
            </div>
            <label>
              Job description <span className="post-job-required">Required</span>
              <textarea name="description" required minLength={20} maxLength={2000} rows={5} placeholder="Describe the task, what is included, how long it should take, and any relevant requirements." />
              <span className="field-hint">Keep it focused on the task. Don’t include street addresses, phone numbers, email addresses, or payment handles.</span>
            </label>
          </fieldset>

          <fieldset className="post-job-section">
            <legend><span>02</span> Area and timing</legend>
            <p className="post-job-section-copy">Use a general area in the public listing. Do not enter a home or unit number.</p>
            <div className="post-job-field-grid">
              <label>
                City <span className="post-job-required">Required</span>
                <input name="city" defaultValue={profile?.city || ''} autoComplete="address-level2" required maxLength={80} />
              </label>
              <label>
                State <span className="post-job-required">Required</span>
                <input name="state" defaultValue={profile?.region || ''} autoComplete="address-level1" required maxLength={40} />
              </label>
              <label className="post-job-field-wide">
                General neighborhood
                <input name="location_text" maxLength={100} placeholder="e.g. Broad Ripple area" />
                <span className="field-hint">Area only — no exact address or map pin.</span>
              </label>
              <label>
                Preferred start
                <input type="datetime-local" name="starts_at" />
                <span className="field-hint">Leave blank if the timing is flexible.</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="post-job-section">
            <legend><span>03</span> Pay and age range</legend>
            <p className="post-job-section-copy">Be upfront about the amount and the age range you can consider.</p>
            <div className="post-job-field-grid">
              <label>
                Pay amount (USD)
                <input name="pay_amount" placeholder="e.g. 25" type="number" min="1" max="10000" step="0.01" inputMode="decimal" />
                <span className="field-hint">Enter the amount in dollars. This field is optional.</span>
              </label>
              <label>
                Pay details
                <input name="pay_label" maxLength={120} placeholder="e.g. $25 for the completed task" />
                <span className="field-hint">Describe the amount or timing, not a payment link or account handle.</span>
              </label>
              <label>
                Minimum teen age
                <select name="teen_min_age" defaultValue="13">
                  {[13, 14, 15, 16, 17].map((age) => <option key={age} value={age}>{age}</option>)}
                </select>
              </label>
              <label>
                Maximum teen age
                <select name="teen_max_age" defaultValue="17">
                  {[13, 14, 15, 16, 17].map((age) => <option key={age} value={age}>{age}</option>)}
                </select>
              </label>
            </div>
            <label className="post-job-check">
              <input type="checkbox" name="requires_guardian_approval" />
              <span>
                <strong>Request guardian approval</strong>
                <small>Flag this listing for guardian approval where that workflow applies.</small>
              </span>
            </label>
          </fieldset>

          <div className="post-job-submit">
            <div>
              <strong>Ready to publish?</strong>
              <p>Check that the task, area, timing, and pay details are accurate.</p>
            </div>
            <SubmitButton full size="lg" pendingLabel="Publishing…" disabled={!isApproved}>
              Publish job listing
            </SubmitButton>
          </div>
          {!isApproved && <p className="post-job-disabled-note">The publish action unlocks after your adult account is approved.</p>}
        </form>

        <aside className="post-job-guidance" aria-label="Posting help">
          <section className="card post-job-guide-card">
            <p className="eyebrow">BEFORE YOU PUBLISH</p>
            <h3>Make the listing easy to understand</h3>
            <ul>
              <li>Describe one clear task and what is included.</li>
              <li>Set a realistic time and an honest pay amount.</li>
              <li>Share only the general neighborhood.</li>
              <li>Keep personal contact details out of the listing.</li>
              <li>Only post work that is appropriate for teens ages 13–17.</li>
            </ul>
          </section>

          <section className="card post-job-guide-card">
            <p className="eyebrow">PAYMENT CLARITY</p>
            <h3>Be clear about expectations</h3>
            <p>MORT does not process, move, hold, guarantee, or enforce payments. The pay details you enter are shown as listing information; MORT does not verify that payment will be made.</p>
          </section>

          <section className="card danger-card post-job-guide-card">
            <p className="eyebrow">LISTING RULES</p>
            <h3>Keep prohibited work off MORT</h3>
            <p>Jobs involving alcohol, tobacco, adult content, dangerous equipment, or anything illegal are prohibited and may be removed.</p>
          </section>
        </aside>
      </div>
    </>
  )
}
