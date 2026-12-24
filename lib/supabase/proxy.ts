import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseOrigin } from '@/lib/supabase/csp-origin.mjs'
import { dashboardHomeForRole, isAppPath, requiredRolesForPath } from '@/lib/route-access.mjs'
import {
  isPersonalEmail,
  isTeenPath,
  PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE,
  rewriteNextForEmail,
} from '@/lib/school-email.mjs'

function loginRedirect(request: NextRequest, pathname: string, search: string) {
  const loginUrl = request.nextUrl.clone()
  loginUrl.pathname = '/login'
  loginUrl.search = ''
  const next = `${pathname}${search}`
  loginUrl.searchParams.set('next', next.startsWith('/app') ? next : '/app')
  loginUrl.searchParams.set('message', 'Sign in to continue where you left off.')
  return NextResponse.redirect(loginUrl)
}

export async function updateSession(request: NextRequest, originalAppPath?: string) {
  const forwardRequest = () => {
    const headers = new Headers(request.headers)
    if (originalAppPath) headers.set('x-mort-request-path', originalAppPath)
    return NextResponse.next({ request: { headers } })
  }
  let response = forwardRequest()
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!configuredUrl || !key) {
    if (isAppPath(request.nextUrl.pathname)) {
      return loginRedirect(request, request.nextUrl.pathname, request.nextUrl.search)
    }
    return response
  }

  let url: string
  try {
    url = getSupabaseOrigin(configuredUrl, process.env.VERCEL_ENV)
  } catch {
    if (isAppPath(request.nextUrl.pathname)) {
      return loginRedirect(request, request.nextUrl.pathname, request.nextUrl.search)
    }
    return response
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = forwardRequest()
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      }
    }
  })

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname

  if (isAppPath(pathname) && !user) {
    return loginRedirect(request, pathname, request.nextUrl.search)
  }

  if (user && isPersonalEmail(user.email)) {
    if (pathname === '/app/onboarding') {
      const requestedNext = request.nextUrl.searchParams.get('next')
      if (requestedNext && isTeenPath(requestedNext)) {
        const redirectUrl = request.nextUrl.clone()
        redirectUrl.searchParams.set('next', rewriteNextForEmail(requestedNext, user.email))
        redirectUrl.searchParams.set('transferred', 'personal_email')
        return NextResponse.redirect(redirectUrl)
      }
    }

    if (isTeenPath(pathname)) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/app/adult'
      redirectUrl.search = ''
      redirectUrl.searchParams.set('transferred', 'personal_email')
      redirectUrl.searchParams.set('message', PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)
      return NextResponse.redirect(redirectUrl)
    }
  }

  const requiredRoles = requiredRolesForPath(pathname)
  if (user && requiredRoles) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, account_status, onboarding_completed_at, date_of_birth')
      .eq('id', user.id)
      .maybeSingle()

    const role = profile?.role
    if (!role || !requiredRoles.includes(role)) {
      const home = dashboardHomeForRole(role)
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = home
      redirectUrl.search = ''
      return NextResponse.redirect(redirectUrl)
    }
  }

  return response
}
