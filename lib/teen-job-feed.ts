import type { SupabaseClient } from '@supabase/supabase-js'

export type TeenJobFeedItem = {
  id: string
  title: string
  description?: string | null
  category?: string | null
  city?: string | null
  region?: string | null
  state?: string | null
  // Deliberately null in teen-facing results: free-form location text can contain an exact address.
  location_text?: string | null
  status?: string | null
  pay_label?: string | null
  pay_amount_cents?: number | null
  requires_guardian_approval?: boolean | null
  teen_min_age?: number | null
  teen_max_age?: number | null
  starts_at?: string | null
}

function sanitizeTeenJob(job: TeenJobFeedItem): TeenJobFeedItem {
  return { ...job, location_text: null }
}

export async function listTeenOpenJobs(
  supabase: SupabaseClient,
  filters: { keyword?: string | null; category?: string | null; limit?: number } = {},
) {
  const { data, error } = await supabase.rpc('list_open_jobs_page', {
    p_keyword: filters.keyword || '',
    p_category: filters.category || null,
    p_limit: filters.limit ?? 50,
  })
  if (error) return { jobs: [] as TeenJobFeedItem[], error: error.message, code: error.code }
  if (!data?.ok) return { jobs: [] as TeenJobFeedItem[], error: data?.code || 'Job feed unavailable', code: data?.code }
  // The adult-entered free-form location field is not safe to expose to teens:
  // it may accidentally contain a street address or other identifying detail.
  const jobs = ((data.items || []) as TeenJobFeedItem[]).map(sanitizeTeenJob)
  return { jobs, error: null, code: null }
}

/**
 * Saved jobs cannot be joined directly to jobs for teen accounts because the
 * jobs table is intentionally hidden by profile RLS. Resolve saved IDs through
 * the same approved marketplace feed and follow its cursor until all IDs are
 * found, the feed ends, or the defensive page cap is reached.
 */
export async function listTeenSavedOpenJobs(supabase: SupabaseClient, savedJobIds: string[]) {
  const uniqueIds = [...new Set(savedJobIds.filter(Boolean))]
  if (!uniqueIds.length) return { jobs: [] as TeenJobFeedItem[], missingIds: [] as string[], incomplete: false, error: null }

  const wanted = new Set(uniqueIds)
  const found = new Map<string, TeenJobFeedItem>()
  let cursorValue: string | null = null
  let cursorId: string | null = null
  let hasMore = true
  let pages = 0

  while (hasMore && found.size < wanted.size && pages < 20) {
    const { data, error } = await supabase.rpc('list_open_jobs_page', {
      p_keyword: '',
      p_category: null,
      p_minimum_pay_cents: null,
      p_payment_type: null,
      p_schedule_type: null,
      p_verification_requirement: null,
      p_requires_guardian_approval: null,
      p_work_environment: null,
      p_city: null,
      p_state: null,
      p_transportation_methods: null,
      p_sort: 'newest',
      p_cursor_value: cursorValue,
      p_cursor_id: cursorId,
      p_limit: 50,
    })
    if (error) return { jobs: [] as TeenJobFeedItem[], missingIds: uniqueIds, incomplete: false, error: error.message }
    if (!data?.ok) return { jobs: [] as TeenJobFeedItem[], missingIds: uniqueIds, incomplete: false, error: data?.code || 'Saved jobs could not be loaded.' }

    for (const raw of (data.items || []) as TeenJobFeedItem[]) {
      if (wanted.has(raw.id)) found.set(raw.id, sanitizeTeenJob(raw))
    }

    hasMore = data.has_more === true
    const next = data.next_cursor
    if (hasMore) {
      if (!next?.value || !next?.id) {
        return { jobs: [] as TeenJobFeedItem[], missingIds: uniqueIds, incomplete: false, error: 'The job feed returned an invalid page cursor.' }
      }
      cursorValue = String(next.value)
      cursorId = String(next.id)
    }
    pages += 1
  }

  const missingIds = uniqueIds.filter((id) => !found.has(id))
  return {
    jobs: uniqueIds.map((id) => found.get(id)).filter((job): job is TeenJobFeedItem => !!job),
    missingIds,
    incomplete: hasMore && pages >= 20,
    error: null,
  }
}

export async function getTeenOpenJob(supabase: SupabaseClient, jobId: string) {
  const feed = await listTeenOpenJobs(supabase, { limit: 50 })
  if (feed.error) return { job: null, error: feed.error }
  return { job: feed.jobs.find((job) => job.id === jobId) || null, error: null }
}
