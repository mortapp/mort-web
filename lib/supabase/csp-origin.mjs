const PRODUCTION_SUPABASE_ORIGIN = 'https://jxbnrkasktbhtiujkhay.supabase.co'
const RETIRED_SUPABASE_ORIGIN = 'https://rakjydmgwwgtdislanbt.supabase.co'
const SUPABASE_HOST_PATTERN = /^[a-z0-9][a-z0-9-]*\.supabase\.co$/i

export function getProductionSupabaseOrigin() {
  return PRODUCTION_SUPABASE_ORIGIN
}

function parseLocalSupabaseOrigin(configuredUrl, deploymentEnvironment) {
  if (deploymentEnvironment === 'production' || deploymentEnvironment === 'preview') return null
  let parsed
  try {
    parsed = new URL(configuredUrl)
  } catch {
    return null
  }
  const localHost = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost'
  if (
    parsed.protocol === 'http:' &&
    localHost &&
    !parsed.username &&
    !parsed.password &&
    (parsed.pathname === '' || parsed.pathname === '/') &&
    !parsed.search &&
    !parsed.hash
  ) {
    return parsed.origin
  }
  return null
}

function parseSupabaseOrigin(configuredUrl, deploymentEnvironment) {
  const candidate = configuredUrl?.trim()
  if (!candidate) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS Supabase project URL')
  }

  const localOrigin = parseLocalSupabaseOrigin(candidate, deploymentEnvironment)
  if (localOrigin) return localOrigin

  let parsed
  try {
    parsed = new URL(candidate)
  } catch {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS Supabase project URL')
  }

  if (
    parsed.protocol !== 'https:' ||
    !SUPABASE_HOST_PATTERN.test(parsed.hostname) ||
    parsed.username ||
    parsed.password ||
    (parsed.port && parsed.port !== '443') ||
    (parsed.pathname !== '' && parsed.pathname !== '/') ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS Supabase project URL')
  }

  return parsed.origin
}

export function resolveDeploymentEnvironment(explicitEnvironment) {
  if (typeof explicitEnvironment === 'string' && explicitEnvironment.length > 0) return explicitEnvironment
  // Browser bundles do not receive VERCEL_ENV unless it is copied to NEXT_PUBLIC_VERCEL_ENV.
  if (typeof process !== 'undefined') {
    return process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV || ''
  }
  return ''
}

export function getSupabaseOrigin(configuredUrl, deploymentEnvironment) {
  const environment = resolveDeploymentEnvironment(deploymentEnvironment)
  // Only an explicit production deployment may fall back to the production project.
  // Local `next dev` / `next start` leave VERCEL_ENV unset and must not inherit it.
  const fallback = environment === 'production' ? PRODUCTION_SUPABASE_ORIGIN : ''
  const origin = parseSupabaseOrigin(configuredUrl?.trim() || fallback, environment)

  if (environment === 'production' && origin !== PRODUCTION_SUPABASE_ORIGIN) {
    throw new Error('Production Supabase origin must be https://jxbnrkasktbhtiujkhay.supabase.co')
  }

  if (origin === RETIRED_SUPABASE_ORIGIN) {
    throw new Error('The retired Supabase project rakjydmgwwgtdislanbt must never be used')
  }

  if (environment !== 'production' && origin === PRODUCTION_SUPABASE_ORIGIN) {
    throw new Error('Preview and development deployments must not use the production Supabase project')
  }

  return origin
}

export function getCspSupabaseOrigin(configuredUrl, deploymentEnvironment) {
  const environment = resolveDeploymentEnvironment(deploymentEnvironment)
  try {
    return getSupabaseOrigin(configuredUrl, environment)
  } catch (error) {
    // Non-production builds must still succeed when QA Supabase is not configured.
    // Runtime clients continue to refuse the production project.
    if (environment !== 'production') {
      return null
    }
    throw error
  }
}

export function assertSupabaseEnvironment(configuredUrl, deploymentEnvironment) {
  return getSupabaseOrigin(configuredUrl, deploymentEnvironment)
}
