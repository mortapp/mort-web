import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type Role = 'teen' | 'adult' | 'guardian' | 'admin' | 'moderator'
type SelfAssignableRole = 'teen' | 'adult' | 'guardian'

// Used only to sanitize signup form metadata for compatibility with the
// existing signup UI. This value is never used to authorize or assign a
// production profile role; the onboarding RPC derives role from date of birth.
export function sanitizeRole(input: unknown): SelfAssignableRole {
  return input === 'adult' || input === 'guardian' || input === 'teen'
    ? input
    : 'teen'
}

function hasSupabaseAuthCookie(items: { name: string }[]) {
  return items.some((c) => c.name.startsWith('sb-') || c.name.includes('auth-token'))
}

/**
 * The auth trigger creates a pending profile. The production bootstrap RPC only
 * fills a missing row and never assigns a role, changes account status, or
 * overwrites user data. Signup metadata is deliberately not used for authz.
 */
export async function ensureProfile(supabase: any, _user: any, _role?: unknown, _displayName?: unknown) {
  const { error } = await supabase.rpc('ensure_my_profile')
  if (error) throw error
}

export async function getSessionProfile() {
  const cookieStore = await cookies()
  const hasAuth = hasSupabaseAuthCookie(cookieStore.getAll())
  const supabase = await createClient()

  // Avoid build-time network calls during static analysis.
  if (!hasAuth) return { supabase, user: null, profile: null }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, profile: null }

  await ensureProfile(supabase, user)
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (error) throw error
  return { supabase, user, profile }
}

async function requestedAppDestination() {
  const value = (await headers()).get('x-mort-request-path')
  if (!value || value.length > 2048) return '/app'
  try {
    const url = new URL(value, 'https://mort.internal')
    if (url.origin !== 'https://mort.internal') return '/app'
    if (url.pathname !== '/app' && !url.pathname.startsWith('/app/')) return '/app'
    return `${url.pathname}${url.search}`
  } catch {
    return '/app'
  }
}

export async function requireAuthenticatedUser() {
  const ctx = await getSessionProfile()
  if (!ctx.user) {
    const params = new URLSearchParams({
      next: await requestedAppDestination(),
      message: 'Sign in to continue where you left off.'
    })
    redirect(`/login?${params.toString()}`)
  }
  if (!ctx.user.email_confirmed_at) {
    await ctx.supabase.auth.signOut()
    redirect('/login?message=' + encodeURIComponent('Verify your email before using MORT. Check your inbox for the verification link.'))
  }
  if (ctx.profile?.account_status === 'suspended') {
    await ctx.supabase.auth.signOut()
    redirect('/login?message=' + encodeURIComponent('This account has been suspended. Contact MORT support if you think this is a mistake.'))
  }
  return ctx as { supabase: any; user: any; profile: any }
}

export async function requireUser() {
  const ctx = await requireAuthenticatedUser()
  // A profile.role value alone is not proof of staff membership. Only active
  // private.user_roles assignments, checked by the caller-bound RPC, bypass
  // marketplace onboarding for an administrator.
  if (ctx.profile?.role === 'admin' || ctx.profile?.role === 'moderator') {
    const { data, error } = await ctx.supabase.rpc('mort_current_staff_roles_v1')
    const hasAssignedStaffRole = !error && (
      (ctx.profile.role === 'admin' && data?.is_admin === true) ||
      (ctx.profile.role === 'moderator' && data?.is_moderator === true)
    )
    if (hasAssignedStaffRole) return ctx
  }
  if (!ctx.profile?.date_of_birth || ctx.profile?.role === 'pending' || !ctx.profile?.onboarding_completed_at) {
    redirect('/app/onboarding?message=' + encodeURIComponent('Finish setting up your MORT account to continue.'))
  }
  return ctx
}

export async function requireRole(roles: Role[]) {
  const ctx = await requireAuthenticatedUser()

  // Staff authorization is sourced from private.user_roles through a
  // caller-bound, SECURITY INVOKER RPC. Do not infer staff access from the
  // user-facing profile role.
  if (roles.includes('admin') || roles.includes('moderator')) {
    const { data, error } = await ctx.supabase.rpc('mort_current_staff_roles_v1')
    const hasRequestedStaffRole = !error && (
      (roles.includes('admin') && data?.is_admin === true) ||
      (roles.includes('moderator') && data?.is_moderator === true)
    )
    if (hasRequestedStaffRole) return ctx
  }

  const profileRole = ctx.profile?.role as Role | null | undefined
  if (!profileRole || (profileRole === 'admin' || profileRole === 'moderator') || !roles.includes(profileRole)) {
    redirect('/app?message=' + encodeURIComponent('The requested staff or account role is not available.'))
  }

  // DOB is a mandatory eligibility gate. Accounts without a saved DOB cannot
  // enter role-protected marketplace surfaces, even if legacy status fields look active.
  if (!ctx.profile?.date_of_birth) {
    redirect('/app/onboarding?message=' + encodeURIComponent('Enter your date of birth to confirm you meet MORT\'s minimum age of 13.'))
  }
  // A completed onboarding record does not activate a pending account.
  // Keep every marketplace dashboard behind the independent account gate.
  if (ctx.profile.account_status !== 'active' || !ctx.profile.onboarding_completed_at) {
    redirect('/app/onboarding?message=' + encodeURIComponent('Your account is pending review. Marketplace access is not enabled yet.'))
  }
  return ctx
}

export function isVerifiedEnough(profile: any) {
  // The backend staff-review RPC (mort_review_verification_case) records
  // 'verified'; the older web vocabulary used 'approved'. Accept both.
  return profile?.verification_status === 'approved' || profile?.verification_status === 'verified'
}
