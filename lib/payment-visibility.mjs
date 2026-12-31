export function paymentVisibilityForRole(role) {
  switch (role) {
    case 'teen':
      return {
        title: 'Earnings and payout visibility',
        summary: 'Teens can review recorded job pay and their own payout-account status. MORT does not currently move task payments on the website.',
        showLedger: true,
        showPayoutStatus: true,
        showGuardianAuthorization: false,
        showStaffOperations: false,
      }
    case 'adult':
      return {
        title: 'Payment preferences and funding visibility',
        summary: 'Adults can review payment preferences and their own Stripe runtime/payout status. Live charges remain disabled until payment processing is authorized.',
        showLedger: true,
        showPayoutStatus: true,
        showGuardianAuthorization: false,
        showStaffOperations: false,
      }
    case 'guardian':
      return {
        title: 'Guardian payment authorization',
        summary: 'Payment authorization and revocation are separate from optional Guardian Mode. A guardian payment account does not change who earned a teen’s pay.',
        showLedger: false,
        showPayoutStatus: true,
        showGuardianAuthorization: true,
        showStaffOperations: false,
      }
    case 'admin':
      return {
        title: 'Staff payment operations',
        summary: 'Staff can review payment runtime status, payout visibility, and dispute queues when the backend permits it. Live money movement stays disabled.',
        showLedger: true,
        showPayoutStatus: true,
        showGuardianAuthorization: false,
        showStaffOperations: true,
      }
    default:
      return {
        title: 'Payment visibility',
        summary: 'Sign in with a completed account to review payment visibility for your role.',
        showLedger: false,
        showPayoutStatus: false,
        showGuardianAuthorization: false,
        showStaffOperations: false,
      }
  }
}

export function stripeStatusLabel(payload) {
  if (!payload || typeof payload !== 'object') return 'Unavailable'
  if (payload.ok === false) return payload.code || payload.message || 'Unavailable'
  return (
    payload.status ||
    payload.payout_status ||
    payload.account_status ||
    payload.runtime_status ||
    (payload.enabled === false ? 'disabled' : null) ||
    'Loaded'
  )
}
