'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth'

function v(fd: FormData, k: string) {
  const x = fd.get(k)
  return x == null ? null : String(x).trim()
}

function fail(message: string): never {
  redirect(`/app/guardian?message=${encodeURIComponent(message)}`)
}

export async function unlinkGuardian(formData: FormData) {
  const { supabase, profile } = await requireRole(['guardian', 'teen', 'admin'])
  const linkId = v(formData, 'link_id')
  const returnTo = profile?.role === 'teen' ? '/app/verify' : '/app/guardian'
  if (!linkId) redirect(`${returnTo}?message=${encodeURIComponent('Missing guardian connection.')}`)

  const { data, error } = await supabase.rpc('unlink_guardian', { p_link_id: linkId })
  if (error) redirect(`${returnTo}?message=${encodeURIComponent(`Unlink failed: ${error.message}`)}`)
  if (data && data.ok === false) {
    redirect(`${returnTo}?message=${encodeURIComponent(data.message || data.code || 'The backend rejected this unlink request.')}`)
  }

  redirect(`${returnTo}?message=${encodeURIComponent('Guardian connection unlinked. Historical records are kept, and oversight for that link has ended.')}`)
}

// Guardian pause/resume goes through the guarded backend RPC, which verifies
// an active, fully-consented guardian link (or admin staff role) before it
// touches the teen's profile, and writes an audit record.
export async function setTeenPaused(formData: FormData) {
  const { supabase } = await requireRole(['guardian', 'admin'])
  const teenId = v(formData, 'teen_id')
  const paused = v(formData, 'paused')

  if (!teenId) fail('Missing teen.')
  if (paused !== 'true' && paused !== 'false') fail('Invalid pause state.')

  const { data, error } = await supabase.rpc('mort_set_guardian_pause_v1', {
    p_teen_id: teenId,
    p_paused: paused === 'true',
  })
  if (error) fail(`Pause update failed: ${error.message}`)
  if (data && data.ok === false) fail(data.message || data.code || 'The backend rejected this request.')

  redirect(
    `/app/guardian?message=${encodeURIComponent(
      paused === 'true' ? 'Teen account paused. They cannot apply to jobs or message until you resume it.' : 'Teen account resumed.'
    )}`
  )
}

export async function unlinkGuardian(formData: FormData) {
  const { supabase } = await requireRole(['guardian', 'admin'])
  const linkId = v(formData, 'link_id')
  if (!linkId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(linkId)) {
    fail('Invalid guardian link.')
  }

  const { data, error } = await supabase.rpc('unlink_guardian', { p_link_id: linkId })
  if (error) fail(`Unlink failed: ${error.message}`)
  if (data && data.ok === false) fail(data.message || data.code || 'The backend rejected this unlink request.')
  revalidatePath('/app/guardian')
  redirect(`/app/guardian?message=${encodeURIComponent('Guardian link revoked.')}`)
}
