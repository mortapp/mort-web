import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
  } catch {
    // Sign-out still returns to login when the auth client cannot be created.
  }
  return NextResponse.redirect(new URL('/login?message=Signed out', req.url))
}
