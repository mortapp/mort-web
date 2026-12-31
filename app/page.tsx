import type { Metadata } from 'next'
import { MortMarketingHome } from '@/components/mort-marketing-home'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'MORT — Local work marketplace',
  description: 'MORT is a local marketplace where eligible teens 13–17 can find nearby work and adults or businesses can post local jobs. Guardians can connect for oversight. MORT does not employ users or process payroll.',
}

export default async function Home() {
  let isSignedIn = false
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    isSignedIn = !!user
  } catch {
    isSignedIn = false
  }

  return <MortMarketingHome isSignedIn={isSignedIn} />
}
