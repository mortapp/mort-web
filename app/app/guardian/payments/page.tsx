import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { stripeStatusLabel } from '@/lib/payment-visibility.mjs'
export const dynamic = 'force-dynamic'

export default async function GuardianPayments() {
  const { supabase, user } = await requireRole(['guardian', 'admin'])
  const [{ data: connections }, { data: payoutStatus, error: payoutError }, { data: runtimeStatus, error: runtimeError }] = await Promise.all([
    supabase
      .from('guardian_links')
      .select('id, status, teen_user_id, teen_consent_at, guardian_consent_at, profiles!guardian_links_teen_user_id_fkey(display_name)')
      .eq('guardian_user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.rpc('get_my_stripe_payout_status'),
    supabase.rpc('get_stripe_runtime_status'),
  ])

  return (
    <>
      <PageHeaderWithActions
        title="Payment authorization"
        eyebrow="Separate from Guardian Mode"
        description="Review payout-account status and connected-teen payment visibility. This page does not pause accounts, approve jobs, or control ads."
      >
        <Link href="/app/guardian" className="btn">Guardian Mode</Link>
        <Link href="/app/payments" className="btn">Payment details</Link>
      </PageHeaderWithActions>

      <div className="warning-box" style={{ marginBottom: 20 }}>
        Guardian payment authorization is independent of optional Guardian Mode. Authorizing or later revoking a payment account does not transfer ownership of a teen’s earnings, and it does not give guardians control over teen reward ads.
      </div>

      <div className="grid two" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3>Your payout / representative account</h3>
          {payoutError ? (
            <div className="warning-box" role="status" style={{ marginTop: 12 }}>Payout status could not be loaded. {payoutError.message}</div>
          ) : (
            <p style={{ marginTop: 12 }}><Status value={stripeStatusLabel(payoutStatus)} /></p>
          )}
        </div>
        <div className="card">
          <h3>Payment runtime</h3>
          {runtimeError ? (
            <div className="warning-box" role="status" style={{ marginTop: 12 }}>Runtime status could not be loaded. {runtimeError.message}</div>
          ) : (
            <p style={{ marginTop: 12 }}><Status value={stripeStatusLabel(runtimeStatus)} /></p>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 12 }}>Connected teens</h3>
        {!connections?.length ? (
          <p style={{ fontSize: 13 }}>No connected teens. Payment authorization stays unavailable until a mutually consented guardian link is active.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Teen</th><th>Link status</th><th>Consent</th></tr></thead>
              <tbody>
                {connections.map((link: any) => (
                  <tr key={link.id}>
                    <td>{link.profiles?.display_name || 'Connected teen'}</td>
                    <td><Status value={link.status} /></td>
                    <td>{link.teen_consent_at && link.guardian_consent_at ? 'Mutual consent recorded' : 'Consent incomplete'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>
          Connect onboarding is not started from this website while live payments remain disabled. If a payout account is later restricted or revoked, that status appears above. Revocation of a payment authorization, when the payment provider supports it, must be completed through the authorized payment workflow. This page does not create live Stripe accounts.
        </p>
      </div>
    </>
  )
}
