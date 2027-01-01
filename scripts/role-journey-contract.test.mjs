import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { roleMayAccessPath } from '../lib/route-access.mjs'

function read(path) {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

test('teen journey pages cover discovery, applications, evidence, earnings, and reviews', () => {
  assert.match(read('../app/app/teen/jobs/page.tsx'), /sanitizeJobSearch/)
  assert.match(read('../app/app/teen/jobs/page.tsx'), /name="category"/)
  assert.match(read('../app/app/teen/applications/page.tsx'), /appsError/)
  assert.match(read('../app/app/teen/active/page.tsx'), /ProofUpload/)
  assert.match(read('../app/app/teen/earnings/page.tsx'), /appsError/)
  assert.match(read('../app/app/teen/reviews/page.tsx'), /requireRole\(\['teen'\]\)/)
  assert.match(read('../app/app/teen/saved/page.tsx'), /savedError/)
})

test('teen saved jobs resolve through the paginated marketplace feed, not the hidden jobs table', () => {
  const saved = read('../app/app/teen/saved/page.tsx')
  const feed = read('../lib/teen-job-feed.ts')
  assert.match(saved, /select\('job_id'\)/)
  assert.match(saved, /listTeenOpenJobsByIds\(supabase, savedIds\)/)
  assert.doesNotMatch(saved, /select\('job_id, jobs\(\*\)'\)/)
  assert.match(feed, /p_cursor_value: cursorValue/)
  assert.match(feed, /p_cursor_id: cursorId/)
  assert.match(feed, /sanitizeTeenJob/)
  assert.match(feed, /pages < 20/)
  assert.match(feed, /listTeenOpenJobsByIds\(supabase, \[jobId\]\)/)
})

test('teen job applications require an explicit schedule confirmation on the server', () => {
  const page = read('../app/app/teen/jobs/[id]/page.tsx')
  const actions = read('../app/app/teen/actions.ts')
  assert.match(page, /name="availability_confirmed" required/)
  assert.match(actions, /v\(formData, 'availability_confirmed'\) !== 'on'/)
  assert.match(actions, /Please confirm that the posted schedule works for you before applying/)
  assert.match(actions, /p_availability_confirmed: true/)
  assert.match(page, /sp\?\.error \|\| sp\?\.message/)
})


test('teen job feed suppresses free-form location text that could expose an exact address', () => {
  const feed = read('../lib/teen-job-feed.ts')
  const detail = read('../app/app/teen/jobs/[id]/page.tsx')
  const saved = read('../app/app/teen/saved/page.tsx')
  assert.match(feed, /function sanitizeTeenJob/)
  assert.match(feed, /return \{ \.\.\.job, location_text: null \}/)
  assert.match(feed, /map\(sanitizeTeenJob\)/)
  assert.doesNotMatch(detail, /job\.location_text/)
  assert.match(detail, /description=\{\`\$\{job\.city\}, \$\{job\.state\}\`\}/)
  assert.doesNotMatch(saved, /locationText=/)
})

test('teen saved jobs resolve through the paginated marketplace feed, not the hidden jobs table', () => {
  const saved = read('../app/app/teen/saved/page.tsx')
  const feed = read('../lib/teen-job-feed.ts')
  assert.match(saved, /select\('job_id'\)/)
  assert.match(saved, /listTeenOpenJobsByIds\(supabase, savedIds\)/)
  assert.doesNotMatch(saved, /select\('job_id, jobs\(\*\)'\)/)
  assert.match(feed, /p_cursor_value: cursorValue/)
  assert.match(feed, /p_cursor_id: cursorId/)
  assert.match(feed, /sanitizeTeenJob/)
  assert.match(feed, /pages < 20/)
  assert.match(feed, /listTeenOpenJobsByIds\(supabase, \[jobId\]\)/)
})

test('teen active jobs show real job progress and link to existing safety and proof actions', () => {
  const active = read('../app/app/teen/active/page.tsx')
  const actions = read('../app/app/teen/actions.ts')
  assert.match(active, /progressFor\(a\.jobs\?\.status\)/)
  assert.match(active, /href="\/app\/safety"/)
  assert.match(active, /href="\/app\/teen\/applications"/)
  assert.match(active, /ProofUpload applicationId=\{a\.id\}/)
  assert.match(active, /a\.jobs\?\.status === 'in_progress'/)
  assert.match(active, /status === 'cancelled'/)
  assert.match(active, /Status unavailable/)
  assert.match(active, /progress\.showSteps &&/)
  assert.match(active, /showSteps: false/)
  assert.match(actions, /complete_active_job_checkin/)
  assert.match(actions, /submit_application_proof/)
  assert.match(actions, /complete_active_job_checkin/)
})

test('adult journey pages cover posting, applicants, assignments, proof review, and completion', () => {
  assert.match(read('../app/app/adult/post-job/page.tsx'), /postJob/)
  assert.match(read('../app/app/adult/applications/page.tsx'), /setApplicationStatus/)
  assert.match(read('../app/app/adult/assignments/page.tsx'), /job_assignments/)
  assert.match(read('../app/app/adult/jobs/[id]/page.tsx'), /reviewApplicationProof/)
  assert.match(read('../app/app/adult/jobs/[id]/page.tsx'), /completeJobAfterProof/)
  assert.match(read('../app/app/adult/reviews/page.tsx'), /reviews/)
  assert.match(read('../app/app/adult/actions.ts'), /review_application_proof/)
  assert.match(read('../app/app/adult/actions.ts'), /complete_job_after_proof/)
})

test('adult job posting form is grouped, accessible, and privacy-conscious without changing publish controls', () => {
  const page = read('../app/app/adult/post-job/page.tsx')
  const picker = read('../components/category-picker.tsx')
  const actions = read('../app/app/adult/actions.ts')
  assert.match(page, /<fieldset className="post-job-section">/)
  assert.ok(page.includes('<legend><span>01</span> Job details</legend>'))
  assert.ok(page.includes('<legend><span>02</span> Area and timing</legend>'))
  assert.ok(page.includes('<legend><span>03</span> Pay and age range</legend>'))
  assert.match(page, /aria-label="Create a job listing"/)
  assert.match(page, /street addresses, phone numbers, email addresses, or payment handles/)
  assert.match(page, /Area only — no exact address or map pin/)
  assert.match(picker, /aria-pressed={active}/)
  assert.ok(actions.includes("requireRole(['adult'])"))
  assert.match(actions, /save_job_draft_or_publish/)
  assert.ok(actions.includes('teenMinAge < 13 || teenMaxAge > 17'))
})

test('guardian journey keeps payment authorization separate and wires consent plus unlink', () => {
  const guardian = read('../app/app/guardian/page.tsx')
  const payments = read('../app/app/guardian/payments/page.tsx')
  const actions = read('../app/app/guardian/actions.ts')
  assert.match(guardian, /\/app\/guardian\/payments/)
  assert.match(guardian, /Payment authorization is a separate page/)
  assert.doesNotMatch(actions, /mort_set_guardian_consent/)
  assert.match(guardian, /legacy consent RPC is disabled/)
  assert.match(actions, /unlink_guardian/)
  assert.match(payments, /requireRole\(\['guardian', 'admin'\]\)/)
  assert.doesNotMatch(payments, /setTeenPaused/)
  assert.match(payments, /does not create live Stripe accounts/)
})

test('staff journey wires job review, proof review, account restore, incidents, and audit visibility', () => {
  const page = read('../app/app/admin/page.tsx')
  const actions = read('../app/app/admin/actions.ts')
  assert.match(actions, /mort_review_job/)
  assert.match(actions, /admin_set_account_status_v2/)
  assert.match(actions, /review_application_proof/)
  assert.match(page, /reviewJob/)
  assert.match(page, /reviewRoleRequest/)
  assert.match(page, /safety_reports/)
  assert.match(page, /admin_audit_log/)
  assert.match(page, /under_review/)
  assert.doesNotMatch(page, /from\('reports'\)/)
  assert.doesNotMatch(page, /from\('incident_cases'\)/)
  assert.doesNotMatch(page, /from\('admin_action_logs'\)/)
  assert.doesNotMatch(page, /from\('support_tickets'\)/)
})

test('safety center is available to every signed-in role without teen-only bounce', () => {
  const safety = read('../app/app/safety/page.tsx')
  assert.match(safety, /requireUser\(\)/)
  assert.doesNotMatch(safety, /requireRole\(\['teen'\]\)/)
  assert.match(safety, /isTeen/)
})

test('cross-role path gates deny unauthorized dashboard URLs', () => {
  assert.equal(roleMayAccessPath('teen', '/app/adult/post-job'), false)
  assert.equal(roleMayAccessPath('adult', '/app/teen/reviews'), false)
  assert.equal(roleMayAccessPath('guardian', '/app/teen/jobs'), false)
  assert.equal(roleMayAccessPath('teen', '/app/guardian/payments'), false)
  assert.equal(roleMayAccessPath('adult', '/app/admin'), false)
  assert.equal(roleMayAccessPath('admin', '/app/admin'), true)
  assert.equal(roleMayAccessPath('teen', '/app/safety'), true)
  assert.equal(roleMayAccessPath('adult', '/app/safety'), true)
})
