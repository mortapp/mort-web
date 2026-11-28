import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const page = readFileSync(new URL('../app/app/verify/page.tsx', import.meta.url), 'utf8')
const receipt = readFileSync(new URL('../components/verification-case-receipt.tsx', import.meta.url), 'utf8')
const adminPage = readFileSync(new URL('../app/app/admin/page.tsx', import.meta.url), 'utf8')
const adminAction = readFileSync(new URL('../app/app/admin/actions.ts', import.meta.url), 'utf8')
const migration = readFileSync(new URL('../supabase/migrations/20261128_verification_applicant_message.sql', import.meta.url), 'utf8')

test('verification page uses the owner-scoped receipt RPC and preserves secure submission gates', () => {
  assert.match(page, /list_my_verification_cases_v2/)
  assert.match(page, /const canSubmitEvidence =/)
  assert.match(page, /hasPendingCase=\{hasPendingCase\}/)
  assert.match(page, /Evidence is stored privately[\s\S]*?authorized MORT reviewers/)
  assert.match(page, /not a safety guarantee or a standalone determination of age/)
})

test('receipt covers each verification result and gives non-fabricated next steps', () => {
  for (const status of ['pending', 'needs_review', 'verified', 'rejected', 'expired']) {
    assert.ok(receipt.includes(`${status}:`), `receipt must label ${status}`)
  }
  assert.match(receipt, /A message from MORT/)
  assert.match(receipt, /verificationCase\.applicant_message/)
  assert.match(receipt, /Contact Support/)
  assert.match(receipt, /A school ID or school email does not prove age on its own/)
  assert.doesNotMatch(receipt, /reviewer_note|evidence_path/)
})

test('staff-only note and applicant message are separate and server validated', () => {
  assert.match(adminPage, /Internal reviewer note \(staff only\)/)
  assert.match(adminPage, /name="applicant_message"/)
  assert.match(adminPage, /required if rejecting/)
  assert.match(adminAction, /mort_review_verification_case_v2/)
  assert.match(adminAction, /p_note: note \|\| null/)
  assert.match(adminAction, /p_applicant_message: applicantMessage \|\| null/)
  assert.match(adminAction, /status === 'rejected' && \(!applicantMessage/)
  assert.doesNotMatch(adminAction, /mort_record_staff_document_review/)
})

test('migration returns only applicant-safe owner case fields and wraps the original guarded review', () => {
  const ownerListFunction = migration.split('CREATE OR REPLACE FUNCTION public.list_my_verification_cases_v2()')[1].split('$function$;')[0]
  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.list_my_verification_cases_v2/)
  assert.match(migration, /WHERE vc\.user_id = \(SELECT auth\.uid\(\)\)/)
  assert.match(migration, /'applicant_message', vc\.applicant_message/)
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.list_my_verification_cases_v2\(\) FROM PUBLIC, anon/)
  assert.match(migration, /p_status = 'rejected'[\s\S]*?char_length\(v_message\) < 3/)
  assert.match(migration, /public\.mort_record_staff_document_review\(p_case_id, 'verified', p_note\)/)
  assert.match(migration, /v_attestation ->> 'ok'/)
  assert.match(migration, /public\.mort_review_verification_case\(p_case_id, p_status, p_note, p_expires_at\)/)
  assert.match(migration, /private\.has_staff_role/)
  assert.match(migration, /char_length\(p_applicant_message\) > 500/)
  assert.doesNotMatch(ownerListFunction, /reviewer_note|evidence_path/)
})
