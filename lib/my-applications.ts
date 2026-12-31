import type { SupabaseClient } from '@supabase/supabase-js'

export type MyApplication = {
  id: string
  job_id: string
  status: string
  note?: string | null
  cover_note?: string | null
  created_at?: string | null
  updated_at?: string | null
  teen_id?: string | null
  applicant_id?: string | null
  teen?: { display_name?: string | null } | null
  profiles?: { display_name?: string | null } | null
  jobs?: Record<string, any> | null
}

export async function listMyJobApplications(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc('get_my_job_applications')
  if (error || data?.ok !== true) {
    return { applications: [] as MyApplication[], error: error?.message || data?.code || 'Applications could not be loaded.' }
  }
  const applications = ((data.items || []) as MyApplication[]).map((item) => ({
    ...item,
    applicant_id: item.teen_id || item.applicant_id,
    cover_note: item.note || item.cover_note,
    profiles: item.teen || item.profiles || null,
  }))
  return { applications, error: null }
}
