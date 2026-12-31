'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrlFromHeaders, safeNext } from '@/lib/site-url'
import { ensureProfile, sanitizeRole } from '@/lib/auth'
import { isLeakedPassword, LEAKED_PASSWORD_MESSAGE } from '@/lib/leaked-password'
import { requestPasswordGuard } from '@/lib/password-guard.mjs'
import { evaluatePasswordPolicy } from '@/lib/password-policy.mjs'
import type { User } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createGoogleSignupState, GOOGLE_SIGNUP_COOKIE, GOOGLE_SIGNUP_COOKIE_PATH } from '@/lib/google-signup-state.mjs'
import { getSupabaseOrigin } from '@/lib/supabase/csp-origin.mjs'
import {
  isPersonalEmail,
  isTeenPath,
  PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE,
  resolveEmailRolePolicy,
  rewriteNextForEmail,
} from '@/lib/school-email.mjs'

const GENERIC_SIGNIN_FAILURE = 'Sign-in could not be completed. Check your email and password. If verification is required, check your inbox for a link.'
const GENERIC_SIGNUP_FAILURE = 'We could not create this account. Check your details or sign in if you already have an account.'
const GENERIC_PASSWORD_RESET_MESSAGE = 'If an account matches that email, a password reset link will be sent. Check your inbox shortly.'

const PASSWORD_GUARD_MESSAGES: Record<string, string> = {
  password_required: 'Enter a password.',
  password_too_short: 'Use at least 12 characters.',
  password_too_long: 'Use a password no longer than 72 UTF-8 bytes.',
  password_invalid_characters: 'Remove control characters from your password.',
  password_complexity_required: 'Use uppercase, lowercase, a number, and a symbol.',
  password_contains_email: 'Do not include your email address in your password.',
  leaked_password_compromised: LEAKED_PASSWORD_MESSAGE,
  leaked_password_check_unavailable: 'Password safety checks are temporarily unavailable. Try again shortly.',
  rate_limited: 'Too many attempts. Wait before trying again.',
  password_guard_unconfigured: 'MORT password security is not configured yet. Try again later.',
  password_guard_unavailable: 'MORT password security is temporarily unavailable. Try again later.',
  password_guard_unexpected_response: 'MORT password security returned an unexpected response. Try again later.',
  authentication_required: 'Sign in again before changing your password.',
  MORT_DOB_REQUIRED: 'Enter your date of birth to create a MORT account.',
  MORT_MINIMUM_AGE_REQUIRED: 'MORT is only available to people age 13 or older.',
}
function passwordGuardMessage(code: string) {
  return PASSWORD_GUARD_MESSAGES[code] || 'Password security could not complete this request. Try again later.'
}
function passwordGuardEnabled() {
  return process.env.MORT_PASSWORD_GUARD_ENABLED === 'true'
}
function passwordGuardConfig() {
  let supabaseUrl = ''
  try {
    supabaseUrl = getSupabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.VERCEL_ENV)
  } catch {
    supabaseUrl = ''
  }
  return {
    supabaseUrl,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  }
}

function msg(path: string, message: string): never { redirect(`${path}${path.includes('?') ? '&' : '?'}message=${encodeURIComponent(message)}`) }

function ageFromDateOfBirth(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  const today = new Date()
  let age = today.getUTCFullYear() - year
  if (today.getUTCMonth() + 1 < month || (today.getUTCMonth() + 1 === month && today.getUTCDate() < day)) age -= 1
  return age
}

function checkedSignupDob(formData: FormData, signupPath: string): { dob: string; age: number } {
  const dob = String(formData.get('date_of_birth') || '')
  const age = ageFromDateOfBirth(dob)
  if (age === null) msg(signupPath, 'Enter a valid date of birth.')
  if (age < 13) msg(signupPath, 'MORT is only available to people age 13 or older.')
  return { dob, age }
}

function signupRole(formData: FormData, age: number) {
  if (age < 18) return 'teen'
  const selected = sanitizeRole(formData.get('role'))
  return selected === 'teen' ? 'adult' : selected
}

export async function signUp(formData: FormData) {
  const signupPath = '/signup'
  const { dob, age } = checkedSignupDob(formData, signupPath)
  const supabase = await createClient()
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const password = String(formData.get('password') || '')
  const requestedBaseRole = signupRole(formData, age)
  const displayName = String(formData.get('display_name') || '').trim()
  const requestedNext = safeNext(String(formData.get('next') || ''), '/app/teen/jobs')
  const emailPolicy = resolveEmailRolePolicy({
    email,
    requestedRole: requestedBaseRole,
    nextPath: requestedNext,
  })
  const role = emailPolicy.effectiveRole
  const next = emailPolicy.effectiveNext
  const safeSignupPath = `/signup?next=${encodeURIComponent(next)}`
  const onboardingPath = `/app/onboarding?next=${encodeURIComponent(next)}`
  const onboardingDestination = emailPolicy.transferredToAdult
    ? `${onboardingPath}&transferred=personal_email`
    : onboardingPath
  const redirectTo = `${await getSiteUrlFromHeaders()}/auth/callback?next=${encodeURIComponent(onboardingDestination)}`
  if (!email) msg(safeSignupPath, 'Enter a valid email address.')
  const signupPolicy = evaluatePasswordPolicy(password, email)
  if (signupPolicy.ok === false) msg(safeSignupPath, passwordGuardMessage(signupPolicy.code))
  if (passwordGuardEnabled()) {
    const guarded = await requestPasswordGuard({
      ...passwordGuardConfig(),
      action: 'signup',
      payload: {
        email,
        password,
        date_of_birth: dob,
        display_name: displayName,
        role,
        redirect_to: redirectTo,
      },
    })
    if (guarded.ok === false) msg(safeSignupPath, passwordGuardMessage(guarded.code))
    const session = guarded.auth?.session
    if (session?.access_token && session.refresh_token) {
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      })
      if (sessionError) msg(safeSignupPath, GENERIC_SIGNUP_FAILURE)
      if (guarded.auth?.user) await ensureProfile(supabase, guarded.auth.user as User, role)
      revalidatePath('/', 'layout')
      redirect(onboardingDestination)
    }
    msg(`/login?next=${encodeURIComponent(next)}`, 'Check your email and click the verification link to activate your MORT account.')
  }
  // Leaked-password protection (HaveIBeenPwned k-anonymity, checked before
  // the password is ever sent to Supabase Auth).
  if (await isLeakedPassword(password)) msg(safeSignupPath, LEAKED_PASSWORD_MESSAGE)

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: { role, display_name: displayName, date_of_birth: dob }
    }
  })
  if (error) {
    if (error.message.includes('MORT_DOB_REQUIRED')) msg(safeSignupPath, 'Enter your date of birth to create a MORT account.')
    if (error.message.includes('MORT_MINIMUM_AGE_REQUIRED')) msg(safeSignupPath, 'MORT is only available to people age 13 or older.')
    msg(safeSignupPath, GENERIC_SIGNUP_FAILURE)
  }
  if (data.user && data.session) {
    await ensureProfile(supabase, data.user, role)
    revalidatePath('/', 'layout')
    redirect(onboardingDestination)
  }
  msg(`/login?next=${encodeURIComponent(next)}`, 'Check your email and click the verification link to activate your MORT account.')
}

export async function login(formData: FormData) {
  const supabase = await createClient()
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const password = String(formData.get('password') || '')
  const next = safeNext(String(formData.get('next') || ''), '/app')
  const safeLoginPath = `/login?next=${encodeURIComponent(next)}`
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  // Supabase rejects unconfirmed emails with "Email not confirmed". Catch that
  // specific case and auto-send a fresh verification link instead of a dead end.
  const unconfirmed = error?.message?.toLowerCase().includes('email not confirmed') ||
    (!error && !data.user?.email_confirmed_at)
  if (unconfirmed) {
    if (!error) await supabase.auth.signOut()
    await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${await getSiteUrlFromHeaders()}/auth/callback?next=${encodeURIComponent(next)}` } }).catch(() => {})
    revalidatePath('/', 'layout')
  }
  if (error || unconfirmed) msg(safeLoginPath, GENERIC_SIGNIN_FAILURE)
  revalidatePath('/', 'layout')
  const effectiveNext = rewriteNextForEmail(next, email)
  if (isPersonalEmail(email) && isTeenPath(next)) {
    redirect(`/app/onboarding?next=${encodeURIComponent('/app/adult')}&transferred=personal_email&message=${encodeURIComponent(PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)}`)
  }
  redirect(effectiveNext)
}

export async function signInWithGoogle(formData: FormData) {
  const supabase = await createClient()
  const source = String(formData.get('source') || 'login') === 'signup' ? 'signup' : 'login'
  const next = safeNext(String(formData.get('next') || ''), '/app')
  let signupState: ReturnType<typeof createGoogleSignupState> | null = null

  if (source === 'signup') {
    const checked = checkedSignupDob(formData, `/signup?next=${encodeURIComponent(next)}`)
    signupState = createGoogleSignupState(checked.dob)
  }

  const callbackUrl = new URL(`${await getSiteUrlFromHeaders()}/auth/callback`)
  callbackUrl.searchParams.set('next', next)
  if (signupState) {
    callbackUrl.searchParams.set('source', 'signup')
    callbackUrl.searchParams.set('signup_nonce', signupState.nonce)
  }

  const fallbackPath = source === 'signup'
    ? `/signup?next=${encodeURIComponent(next)}`
    : `/login?next=${encodeURIComponent(next)}`

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callbackUrl.toString() }
  })

  if (error) msg(fallbackPath, error.message)
  if (!data?.url) msg(fallbackPath, 'Google sign-in is not configured yet. Check Supabase Auth provider settings.')
  if (signupState) {
    const cookieStore = await cookies()
    cookieStore.set(GOOGLE_SIGNUP_COOKIE, signupState.cookieValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: GOOGLE_SIGNUP_COOKIE_PATH,
      maxAge: 300,
    })
  }
  redirect(data.url)
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login?message=Signed out')
}

export async function sendPasswordReset(formData: FormData) {
  const supabase = await createClient()
  const email = String(formData.get('email') || '').trim().toLowerCase()
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await getSiteUrlFromHeaders()}/auth/callback?next=/update-password` }).catch(() => {})
  msg('/login', GENERIC_PASSWORD_RESET_MESSAGE)
}

export async function updatePassword(formData: FormData) {
  const supabase = await createClient()
  const password = String(formData.get('password') || '')
  const updatePolicy = evaluatePasswordPolicy(password)
  if (updatePolicy.ok === false) msg('/update-password', passwordGuardMessage(updatePolicy.code))
  if (passwordGuardEnabled()) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) msg('/login?next=/update-password', 'Sign in again before changing your password.')
    const guarded = await requestPasswordGuard({
      ...passwordGuardConfig(),
      action: 'update_password',
      payload: { password },
      accessToken: session.access_token,
    })
    if (guarded.ok === false) msg('/update-password', passwordGuardMessage(guarded.code))
    const updatedSession = guarded.auth?.session
    if (updatedSession?.access_token && updatedSession.refresh_token) {
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: updatedSession.access_token,
        refresh_token: updatedSession.refresh_token,
      })
      if (sessionError) {
        await supabase.auth.signOut().catch(() => {})
        msg('/login', 'Password updated. Sign in again with your new password.')
      }
    }
    msg('/app/profile', 'Password updated.')
  }
  if (await isLeakedPassword(password)) msg('/update-password', LEAKED_PASSWORD_MESSAGE)
  const { error } = await supabase.auth.updateUser({ password })
  if (error) msg('/update-password', error.message)
  msg('/app/profile', 'Password updated.')
}
