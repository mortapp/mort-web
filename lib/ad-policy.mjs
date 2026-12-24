export const HOME_DASHBOARD_PLACEMENTS = new Set([
  'teen_dashboard_home',
  'adult_dashboard_home',
  'guardian_dashboard_home',
  'staff_dashboard_home',
  'dashboard_home',
])

export const SENSITIVE_PLACEMENTS = new Set([
  'auth',
  'onboarding',
  'age_gate',
  'safety_ping',
  'report',
  'messages',
  'guardian_approval',
  'proof_upload',
  'verification',
  'payment_preference',
  'admin',
  'paywall',
  'safety',
])

function normalizedRole(role) {
  return typeof role === 'string' ? role.trim().toLowerCase() : ''
}

function numericAge(age) {
  if (age == null || age === '') return null
  const value = Number(age)
  return Number.isFinite(value) ? value : null
}

export function isTeenAudience({ role, age }) {
  const userRole = normalizedRole(role)
  const userAge = numericAge(age)
  if (userRole === 'teen') return true
  if (userAge != null && userAge < 18) return true
  if (userAge == null && userRole !== 'adult' && userRole !== 'guardian' && userRole !== 'admin') return true
  return false
}

export function webAdDecision({
  role,
  age,
  format,
  placement,
  personalizedOptOut = false,
  guardianControllingTeenRewards = false,
} = {}) {
  const adFormat = typeof format === 'string' ? format.trim().toLowerCase() : ''
  const adPlacement = typeof placement === 'string' ? placement.trim().toLowerCase() : ''
  const teen = isTeenAudience({ role, age })

  if (guardianControllingTeenRewards) {
    return {
      canRequest: false,
      personalized: false,
      reason: 'Guardians cannot control teen reward ads.',
    }
  }

  if (SENSITIVE_PLACEMENTS.has(adPlacement)) {
    return {
      canRequest: false,
      personalized: false,
      reason: 'Ads are blocked on safety-critical and account screens.',
    }
  }

  if (HOME_DASHBOARD_PLACEMENTS.has(adPlacement) && (adFormat === 'banner' || adFormat === '')) {
    return {
      canRequest: false,
      personalized: false,
      reason: 'Dashboard home pages do not show banner ads.',
    }
  }

  if (adFormat === 'rewarded') {
    if (teen) {
      return {
        canRequest: false,
        personalized: false,
        reason: 'Teens must not receive rewarded-ad requests.',
      }
    }
    return {
      canRequest: false,
      personalized: false,
      reason: 'Rewarded ads are not offered on the website.',
    }
  }

  if (teen) {
    return {
      canRequest: false,
      personalized: false,
      reason: 'Teen accounts do not receive personalized ads.',
    }
  }

  if (normalizedRole(role) === 'adult' && adFormat === 'banner') {
    if (personalizedOptOut) {
      return {
        canRequest: true,
        personalized: false,
        reason: 'Adult personalized ads are opted out; only non-personalized ads may be requested.',
      }
    }
    return {
      canRequest: true,
      personalized: true,
      reason: 'Adult personalized ads are enabled unless the adult opts out.',
    }
  }

  return {
    canRequest: false,
    personalized: false,
    reason: 'This placement does not request ads.',
  }
}

export function guardianMayControlTeenRewardAds() {
  return false
}
