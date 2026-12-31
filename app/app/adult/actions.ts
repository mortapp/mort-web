'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth'
import { dollarsToCents } from '@/lib/money'
import { validateProofReview } from '@/lib/staff-moderation.mjs'

function v(fd: FormData,k:string){const x=fd.get(k); return x==null?null:String(x).trim()}
function rpcText(data: any, fallback = 'The backend rejected this request.') {
  return data?.message || data?.code || fallback
}
function getJobPayload(formData: FormData, profile: any) {
  const teenMinAge = Number(v(formData,'teen_min_age') || 13)
  const teenMaxAge = Number(v(formData,'teen_max_age') || 17)
  if (!Number.isInteger(teenMinAge) || !Number.isInteger(teenMaxAge) || teenMinAge < 13 || teenMaxAge > 17 || teenMinAge > teenMaxAge) {
    return { error: 'Choose a valid teen age range from 13 to 17.' }
  }
  const amount = dollarsToCents(formData.get('pay_amount'))
  return {
    payload: {
      title: v(formData,'title') || 'Local job',
      description: v(formData,'description') || 'No description provided',
      summary: v(formData,'description')?.slice(0, 180) || null,
      category: v(formData,'category') || 'other',
      location_text: v(formData,'location_text') || 'Approximate location shared after approval',
      city: v(formData,'city') || profile?.city || 'Indianapolis',
      state: v(formData,'state') || profile?.region || 'IN',
      adult_job_amount_cents: amount,
      pay_label: v(formData,'pay_label'),
      teen_min_age: teenMinAge,
      teen_max_age: teenMaxAge,
      requires_guardian_approval: formData.get('requires_guardian_approval') === 'on',
      estimated_duration_minutes: 60,
      workers_needed: 1,
      travel_radius_miles: 10,
      work_environment: 'unspecified',
      location_type: 'unspecified',
      physical_requirements: ['no physical requirement'],
      proof_expected: false,
      schedule_type: 'flexible',
      recurring: false,
      urgency: 'normal',
      payment_method: 'cash',
      payment_type: 'after_completion',
      payment_timing: 'after_completion',
      tip_allowed: true,
      applications_open: true,
      starts_at: v(formData,'starts_at') || null,
      acceptable_transportation_methods: ['walking','bicycle','car','public_transit','rideshare','other'],
    }
  }
}

export async function postJob(formData: FormData) {
  const { supabase, profile } = await requireRole(['adult'])
  if (profile?.verification_status !== 'approved' && profile?.verification_status !== 'verified') redirect('/app/verify?error=' + encodeURIComponent('Adults must be approved before posting jobs.'))
  const built = getJobPayload(formData, profile)
  if ('error' in built) redirect('/app/adult/post-job?message=' + encodeURIComponent(built.error!))
  const client_request_id = v(formData,'client_request_id')
  if (!client_request_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(client_request_id)) {
    redirect('/app/adult/post-job?error=' + encodeURIComponent('Refresh the page and try publishing again.'))
  }

  const { data, error } = await supabase.rpc('save_job_draft_or_publish', {
    p_job_id: null,
    p_client_request_id: client_request_id,
    p_payload: built.payload,
    p_publish: true,
  })
  if (error) redirect(`/app/adult/post-job?error=${encodeURIComponent(error.message)}`)
  if (!data?.ok) redirect(`/app/adult/post-job?error=${encodeURIComponent(rpcText(data, 'Job could not be published.'))}`)
  revalidatePath('/app/adult/jobs')
  redirect('/app/adult/jobs?message=Job posted')
}

// The backend's update_my_job_application_status only allows the job
// poster's decisions: accepted, shortlisted, rejected, viewed. Job-level
// in_progress/completed states are managed on the job, not the application.
function actionForApplicationStatus(status: string | null) {
  if (status === 'accepted') return 'accepted'
  if (status === 'rejected') return 'rejected'
  if (status === 'shortlisted') return 'shortlisted'
  if (status === 'viewed') return 'viewed'
  return null
}

export async function setApplicationStatus(formData: FormData) {
  const { supabase } = await requireRole(['adult'])
  const application_id = v(formData,'application_id')
  const action = actionForApplicationStatus(v(formData,'status'))
  const client_request_id = v(formData,'client_request_id')
  const expected_updated_at = v(formData,'expected_updated_at')
  if (!application_id) redirect('/app/adult/applications?message=' + encodeURIComponent('Missing application.'))
  if (!action) redirect('/app/adult/applications?message=' + encodeURIComponent('That application action is not allowed here.'))
  if (!client_request_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(client_request_id)) {
    redirect('/app/adult/applications?error=' + encodeURIComponent('Refresh the page and try the application decision again.'))
  }

  const { data, error } = await supabase.rpc('update_my_job_application_status_v3', {
    p_application_id: application_id,
    p_action: action,
    p_client_request_id: client_request_id,
    p_expected_updated_at: expected_updated_at || null,
  })
  if (error) redirect(`/app/adult/applications?error=${encodeURIComponent(error.message)}`)
  if (!data?.ok) redirect(`/app/adult/applications?error=${encodeURIComponent(rpcText(data, 'Application was not updated.'))}`)
  revalidatePath('/app/adult/applications')
  revalidatePath('/app/adult/jobs')
  redirect('/app/adult/applications?message=Application updated')
}

function jobActionForStatus(status: string | null) {
  if (status === 'paused') return 'pause'
  if (status === 'open') return 'resume'
  if (status === 'cancelled') return 'cancel'
  return null
}

export async function setJobStatus(formData: FormData) {
  const { supabase } = await requireRole(['adult'])
  const job_id = v(formData,'job_id')
  const action = jobActionForStatus(v(formData,'status'))
  const client_request_id = v(formData,'client_request_id')
  const expected_updated_at = v(formData,'expected_updated_at')
  if (!job_id) redirect('/app/adult/jobs?message=' + encodeURIComponent('Missing job.'))
  if (!action) redirect('/app/adult/jobs?message=' + encodeURIComponent('That job action is not supported by the live backend.'))
  if (!client_request_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(client_request_id)) {
    redirect('/app/adult/jobs?error=' + encodeURIComponent('Refresh the page and try the job action again.'))
  }

  const { data, error } = await supabase.rpc('manage_job_v2', {
    p_job_id: job_id,
    p_action: action,
    p_reason: null,
    p_client_request_id: client_request_id,
    p_expected_updated_at: expected_updated_at || null,
  })
  if (error) redirect(`/app/adult/jobs?error=${encodeURIComponent(error.message)}`)
  if (!data?.ok) redirect(`/app/adult/jobs?error=${encodeURIComponent(rpcText(data, 'Job was not updated.'))}`)
  revalidatePath('/app/adult/jobs')
  redirect('/app/adult/jobs?message=Job updated')
}

export async function reviewApplicationProof(formData: FormData) {
  const { supabase } = await requireRole(['adult'])
  const jobId = v(formData, 'job_id')
  const parsed = validateProofReview({
    proofId: v(formData, 'proof_id'),
    action: v(formData, 'action'),
    note: v(formData, 'note'),
  })
  const back = jobId ? `/app/adult/jobs/${jobId}` : '/app/adult/jobs'
  if ('error' in parsed) redirect(`${back}?error=${encodeURIComponent(parsed.error)}`)

  const { data, error } = await supabase.rpc('review_application_proof', {
    p_proof_id: parsed.proofId,
    p_action: parsed.action,
    p_note: parsed.note,
  })
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`)
  if (data && data.ok === false) redirect(`${back}?error=${encodeURIComponent(rpcText(data, 'Proof review was rejected.'))}`)
  revalidatePath(back)
  redirect(`${back}?message=${encodeURIComponent(`Proof marked ${parsed.action}.`)}`)
}

export async function completeJobAfterProof(formData: FormData) {
  const { supabase } = await requireRole(['adult'])
  const jobId = v(formData, 'job_id')
  const applicationId = v(formData, 'application_id')
  const proofId = v(formData, 'proof_id')
  const back = jobId ? `/app/adult/jobs/${jobId}` : '/app/adult/jobs'
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (!applicationId || !proofId || !uuid.test(applicationId) || !uuid.test(proofId)) redirect(`${back}?error=${encodeURIComponent('Missing application or proof for completion.')}`)

  const { data, error } = await supabase.rpc('complete_job_after_proof', {
    p_application_id: applicationId,
    p_proof_id: proofId,
  })
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`)
  if (data && data.ok === false) redirect(`${back}?error=${encodeURIComponent(rpcText(data, 'Job completion was rejected.'))}`)
  revalidatePath(back)
  revalidatePath('/app/adult/assignments')
  redirect(`${back}?message=${encodeURIComponent('Job marked complete after proof review.')}`)
}
