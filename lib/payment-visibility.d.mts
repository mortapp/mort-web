export function paymentVisibilityForRole(role?: string | null): {
  title: string
  summary: string
  showLedger: boolean
  showPayoutStatus: boolean
  showGuardianAuthorization: boolean
  showStaffOperations: boolean
}

export function stripeStatusLabel(payload: unknown): string
