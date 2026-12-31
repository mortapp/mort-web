// Shared school-email classifier and teen -> adult auto-transfer policy.
// Teenagers are only allowed to log in / onboard as teens with a school email.
// Any personal (non-school) email is automatically treated and transferred as an Adult account.

export const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'ymail.com',
  'rocketmail.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'pm.me',
  'mail.com',
  'zoho.com',
  'zohomail.com',
  'yandex.com',
  'yandex.ru',
  'gmx.com',
  'gmx.net',
  'fastmail.com',
  'tutanota.com',
  'tuta.io',
  'hey.com',
  'inbox.com',
  'comcast.net',
  'verizon.net',
  'att.net',
  'sbcglobal.net',
  'cox.net',
  'charter.net',
  'earthlink.net',
  'agentmail.to',
  'duck.com',
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
])

export const PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE =
  "Teen accounts require a school email. Because you signed in with a personal email, you've been automatically switched to an Adult account. If you're a teen, sign out and log in with your school email."

export function extractEmailDomain(email) {
  if (typeof email !== 'string') return null
  const normalized = email.trim().toLowerCase()
  const at = normalized.lastIndexOf('@')
  if (at <= 0 || at === normalized.length - 1) return null
  const local = normalized.slice(0, at)
  const domain = normalized.slice(at + 1)
  if (!local || !domain || domain.includes(' ') || !domain.includes('.')) return null
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return null
  return domain
}

function configuredApprovedDomains(extraAllowedDomains = []) {
  const fromEnv =
    typeof process !== 'undefined' && process.env && typeof process.env.MORT_APPROVED_SCHOOL_DOMAINS === 'string'
      ? process.env.MORT_APPROVED_SCHOOL_DOMAINS.split(',')
      : []
  const out = new Set()
  for (const raw of [...fromEnv, ...(Array.isArray(extraAllowedDomains) ? extraAllowedDomains : [])]) {
    const cleaned = String(raw || '').trim().toLowerCase().replace(/^@/, '')
    if (cleaned) out.add(cleaned)
  }
  return out
}

export function isSchoolEmail(email, extraAllowedDomains = []) {
  const domain = extractEmailDomain(email)
  if (!domain) return false
  if (PERSONAL_EMAIL_DOMAINS.has(domain)) return false

  const allowlist = configuredApprovedDomains(extraAllowedDomains)
  for (const allowed of allowlist) {
    if (domain === allowed || domain.endsWith(`.${allowed}`)) return true
  }

  // Standard academic and K-12 school domain patterns.
  if (domain.endsWith('.edu')) return true
  if (/\.edu\.[a-z]{2}$/.test(domain)) return true
  if (/\.ac\.[a-z]{2}$/.test(domain)) return true
  if (/\.sch\.[a-z]{2}$/.test(domain)) return true
  if (/(^|\.)k12\.[a-z]{2}\.us$/.test(domain)) return true
  if (/(^|\.)k12\.[a-z0-9-]+(\.[a-z]{2,})+$/.test(domain)) return true
  if (domain.endsWith('.school') || domain.endsWith('.schools')) return true

  return false
}

export function isPersonalEmail(email, extraAllowedDomains = []) {
  const domain = extractEmailDomain(email)
  if (!domain) return false
  return !isSchoolEmail(email, extraAllowedDomains)
}

export function isTeenPath(pathname) {
  if (typeof pathname !== 'string') return false
  const clean = pathname.split('?')[0].split('#')[0]
  return clean === '/app/teen' || clean.startsWith('/app/teen/')
}

export function isBusinessPath(pathname) {
  if (typeof pathname !== 'string') return false
  const clean = pathname.split('?')[0].split('#')[0]
  return clean === '/app/business' || clean.startsWith('/app/business/')
}

export function rewriteNextForEmail(nextPath, email, extraAllowedDomains = []) {
  const fallback = typeof nextPath === 'string' && nextPath.startsWith('/') ? nextPath : '/app'
  if (isPersonalEmail(email, extraAllowedDomains) && isTeenPath(fallback)) {
    return '/app/adult'
  }
  return fallback
}

export function personalEmailTransferPath({
  email,
  profileRole = null,
  onboardingCompleted = false,
  accountStatus = null,
} = {}) {
  if (!isPersonalEmail(email) || profileRole === 'admin') return null
  if (profileRole === 'adult' && onboardingCompleted && accountStatus === 'active') {
    return `/app/adult?transferred=personal_email&message=${encodeURIComponent(PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)}`
  }
  return `/app/onboarding?next=${encodeURIComponent('/app/adult')}&transferred=personal_email&message=${encodeURIComponent(PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)}`
}

export function resolveEmailRolePolicy({
  email,
  requestedRole = null,
  profileRole = null,
  nextPath = '/app',
  extraAllowedDomains = [],
}) {
  const isSchool = isSchoolEmail(email, extraAllowedDomains)
  const isPersonal = isPersonalEmail(email, extraAllowedDomains)

  if (profileRole === 'admin') {
    return {
      isSchool,
      isPersonal,
      effectiveRole: 'admin',
      transferredToAdult: false,
      effectiveNext: nextPath || '/app/admin',
      notice: null,
    }
  }

  if (isPersonal) {
    const requestedTeen = requestedRole === 'teen' || profileRole === 'teen' || isTeenPath(nextPath)
    const effectiveRole = requestedRole === 'guardian' || profileRole === 'guardian' ? 'guardian' : 'adult'
    const effectiveNext = isTeenPath(nextPath) ? '/app/adult' : (nextPath || '/app/adult')
    return {
      isSchool: false,
      isPersonal: true,
      effectiveRole,
      transferredToAdult: requestedTeen,
      effectiveNext,
      notice: requestedTeen ? PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE : null,
    }
  }

  return {
    isSchool,
    isPersonal: false,
    effectiveRole: requestedRole || profileRole || 'teen',
    transferredToAdult: false,
    effectiveNext: nextPath || '/app',
    notice: null,
  }
}
