import type { SupabaseClient } from '@supabase/supabase-js'

export type TeenJobFeedItem = {
  id: string
  title: string
  description?: string | null
  category?: string | null
  city?: string | null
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
  const jobs = ((data.items || []) as TeenJobFeedItem[]).map((job) => ({ ...job, location_text: null }))
  return { jobs, error: null, code: null }
}

export async function getTeenOpenJob(supabase: SupabaseClient, jobId: string) {
  const feed = await listTeenOpenJobs(supabase, { limit: 50 })
  if (feed.error) return { job: null, error: feed.error }
  return { job: feed.jobs.find((job) => job.id === jobId) || null, error: null }
}
