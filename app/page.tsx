import { MortMarketingHome } from '@/components/mort-marketing-home'
import { createClient } from '@/lib/supabase/server'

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
