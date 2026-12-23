import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getSupabaseOrigin } from '@/lib/supabase/csp-origin.mjs'

export async function createClient() {
  const cookieStore = await cookies()
  const url = getSupabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.VERCEL_ENV)
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot set cookies. Proxy refresh handles it.
        }
      }
    }
  })
}
