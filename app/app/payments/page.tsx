import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { savePaymentPreference } from '@/app/app/actions'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { SubmitButton } from '@/components/submit-button'
import { Toast } from '@/components/toast'
import { paymentVisibilityForRole, stripeStatusLabel } from '@/lib/payment-visibility.mjs'
import { centsToDollars } from '@/lib/money'
export const dynamic = 'force-dynamic'

export default async function Payments({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const { supabase, user, profile } = await requireUser()
  const sp = await searchParams
  const pref = profile?.payment_preference || 'none'
  const visibility = paymentVisibilityForRole(profile?.role)
  const [{ data: payoutStatus, error: payoutError }, { data: runtimeStatus, error: runtimeError }] = await Promise.all([
    supabase.rpc('get_my_stripe_payout_status'),
    supabase.rpc('get_stripe_runtime_status'),
  ])

  let ledger: any[] = []
  if (visibility.showLedger && profile?.role === 'teen') {
    const { data } = await supabase
      .from('job_applications')
      .select('id, status, jobs(title, pay_label, pay_amount_cents, status)')
      .eq('applicant_id', user.id)
      .eq('status', 'accepted')
      .order('created_at', { ascending: false })
      .limit(20)
    ledger = data || []
  }
  if (visibility.showLedger && (profile?.role === 'adult' || profile?.role === 'admin')) {
    const { data: jobs } = await supabase.from('jobs').select('id, title, pay_label, pay_amount_cents, status').eq('poster_id', user.id).order('created_at', { ascending: false }).limit(20)
    ledger = jobs || []
  }

  return (
    <>
      <PageHeaderWithActions title={visibility.title} eyebrow="Role payment visibility">
        <p>{visibility.summary}</p>
      </PageHeaderWithActions>
      <Toast message={sp?.message} />

      <div className="warning-box" style={{ marginBottom: 20 }}>
        Payment preference saving is disabled by design in this web build. Do not add bank details, card numbers, SSNs, or service-role keys. Live Stripe charges remain off.
      </div>

      {profile?.role === 'guardian' && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3>Guardian payment authorization</h3>
          <p style={{ fontSize: 14, marginTop: 8 }}>
            This payment view is separate from Guardian Mode. Guardian Mode covers optional oversight, pause/resume, applications, and safety pings.
            Payment authorization, payout-account status, and any later revocation belong here and do not change who earned a teen’s pay.
          </p>
          <p style={{ marginTop: 12 }}><Link href="/app/guardian">Return to Guardian Mode</Link></p>
        </div>
      )}

      <div className="grid two" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3>Payout account status</h3>
          {payoutError ? (
            <div className="warning-box" role="status" style={{ marginTop: 12 }}>Payout status could not be loaded. {payoutError.message}</div>
          ) : (
            <p style={{ marginTop: 12 }}><Status value={stripeStatusLabel(payoutStatus)} /></p>
          )}
        </div>
        <div className="card">
          <h3>Stripe runtime</h3>
          {runtimeError ? (
            <div className="warning-box" role="status" style={{ marginTop: 12 }}>Runtime status could not be loaded. {runtimeError.message}</div>
          ) : (
            <p style={{ marginTop: 12 }}><Status value={stripeStatusLabel(runtimeStatus)} /></p>
          )}
        </div>
      </div>

      {visibility.showLedger && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12 }}>{profile?.role === 'teen' ? 'Recorded earnings' : 'Posted job pay'}</h3>
          {!ledger.length ? (
            <p style={{ fontSize: 13 }}>No payment ledger rows are visible for this account yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Job</th><th>Pay</th><th>Status</th></tr></thead>
                <tbody>
                  {ledger.map((row: any) => (
                    <tr key={row.id}>
                      <td>{row.jobs?.title || row.title || 'Job'}</td>
                      <td>{row.jobs?.pay_label || row.pay_label || centsToDollars(row.jobs?.pay_amount_cents || row.pay_amount_cents)}</td>
                      <td><Status value={row.jobs?.status || row.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {visibility.showStaffOperations && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3>Staff payment operations</h3>
          <p style={{ fontSize: 14, marginTop: 8 }}>Review payment disputes and support cases from the staff dashboard. This page does not execute charges, refunds, or transfers.</p>
          <p style={{ marginTop: 12 }}><Link href="/app/admin" className="btn">Open staff dashboard</Link></p>
        </div>
      )}

      <form action={savePaymentPreference} className="card form" style={{ maxWidth: 480 }}>
        <label>Current profile preference<input value={pref} readOnly /></label>
        <label>
          Preference
          <select name="preference" defaultValue={pref} disabled>
            <option value="cash">Cash</option>
            <option value="cash_app">Cash App</option>
            <option value="square_link">Square link</option>
            <option value="flexible">Flexible</option>
            <option value="none">None yet</option>
          </select>
        </label>
        <label>Cash App tag<input name="cash_app_tag" placeholder="$yourtag" disabled /></label>
        <label>Square URL<input name="square_url" disabled /></label>
        <label>Note<textarea name="note" disabled /></label>
        <SubmitButton pendingLabel="Checking…">Why can&apos;t I save?</SubmitButton>
      </form>
    </>
  )
}
