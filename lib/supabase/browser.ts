import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseOrigin } from '@/lib/supabase/csp-origin.mjs'

export function createClient() {
  const url = getSupabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV)
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!key) throw new Error('Missing Supabase public environment variables')
  return createBrowserClient(url, key)
}
