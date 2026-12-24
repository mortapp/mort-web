const PRODUCTION_SUPABASE_ORIGIN = 'https://jxbnrkasktbhtiujkhay.supabase.co'
const RETIRED_SUPABASE_ORIGIN = 'https://rakjydmgwwgtdislanbt.supabase.co'
const SUPABASE_HOST_PATTERN = /^[a-z0-9][a-z0-9-]*\.supabase\.co$/i

export function getProductionSupabaseOrigin() {
  return PRODUCTION_SUPABASE_ORIGIN
}

function parseSupabaseOrigin(configuredUrl) {
  const candidate = configuredUrl?.trim()
  if (!candidate) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS Supabase project URL')
  }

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

export function getSupabaseOrigin(configuredUrl, deploymentEnvironment) {
  const environment = deploymentEnvironment || ''
  const fallback = environment === 'production' || environment === ''
    ? PRODUCTION_SUPABASE_ORIGIN
    : ''
  const origin = parseSupabaseOrigin(configuredUrl?.trim() || fallback)

  if (environment === 'production' && origin !== PRODUCTION_SUPABASE_ORIGIN) {
    throw new Error('Production Supabase origin must be https://jxbnrkasktbhtiujkhay.supabase.co')
  }

  if (origin === RETIRED_SUPABASE_ORIGIN) {
    throw new Error('The retired Supabase project rakjydmgwwgtdislanbt must never be used')
  }

  if ((environment === 'preview' || environment === 'development') && origin === PRODUCTION_SUPABASE_ORIGIN) {
    throw new Error('Preview and development deployments must not use the production Supabase project')
  }

  return origin
}

export function getCspSupabaseOrigin(configuredUrl, deploymentEnvironment) {
  try {
    return getSupabaseOrigin(configuredUrl, deploymentEnvironment)
  } catch (error) {
    // Preview builds must still succeed when QA Supabase is not configured.
    // Runtime clients continue to refuse the production project.
    if (deploymentEnvironment === 'preview' || deploymentEnvironment === 'development') {
      return null
    }
    throw error
  }
}

export function assertSupabaseEnvironment(configuredUrl, deploymentEnvironment) {
  return getSupabaseOrigin(configuredUrl, deploymentEnvironment)
}
