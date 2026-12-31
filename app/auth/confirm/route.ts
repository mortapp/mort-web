import { type EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/site-url.mjs'
import { ensureProfile } from '@/lib/auth'
import {
  isPersonalEmail,
  isTeenPath,
  PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE,
  rewriteNextForEmail,
} from '@/lib/school-email.mjs'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const token_hash = requestUrl.searchParams.get('token_hash')
  const type = requestUrl.searchParams.get('type') as EmailOtpType | null
  const next = safeNext(requestUrl.searchParams.get('next'), '/app/onboarding')

  if (token_hash && type) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) await ensureProfile(supabase, user, null)
      const destination = new URL(
        user && isPersonalEmail(user.email) && isTeenPath(next)
          ? '/app/onboarding?next=%2Fapp%2Fadult'
          : rewriteNextForEmail(next, user?.email),
        requestUrl.origin,
      )
      if (user && isPersonalEmail(user.email)) {
        if (isTeenPath(next)) {
          destination.searchParams.set('transferred', 'personal_email')
          destination.searchParams.set('message', PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)
        } else if (destination.pathname === '/app/onboarding') {
          const innerNext = destination.searchParams.get('next')
          if (innerNext && isTeenPath(innerNext)) {
            destination.searchParams.set('next', '/app/adult')
            destination.searchParams.set('transferred', 'personal_email')
          }
        }
      }
      return NextResponse.redirect(destination)
    }
  }

  return NextResponse.redirect(new URL('/auth/auth-code-error', requestUrl.origin))
}
