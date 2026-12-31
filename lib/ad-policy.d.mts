export const HOME_DASHBOARD_PLACEMENTS: Set<string>
export const SENSITIVE_PLACEMENTS: Set<string>

export function isTeenAudience(input: { role?: string | null; age?: number | null }): boolean

export function webAdDecision(input?: {
  role?: string | null
  age?: number | null
  format?: string | null
  placement?: string | null
  personalizedOptOut?: boolean
  guardianControllingTeenRewards?: boolean
}): {
  canRequest: boolean
  personalized: boolean
  reason: string
}

export function guardianMayControlTeenRewardAds(): boolean
