import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  isBusinessPath,
  isPersonalEmail,
  isSchoolEmail,
  isTeenPath,
  PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE,
  personalEmailTransferPath,
  resolveEmailRolePolicy,
  rewriteNextForEmail,
} from '../lib/school-email.mjs'

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8')

test('school-email classifier accepts academic and K-12 school domains', () => {
  for (const email of [
    'student@indiana.edu',
    'maya@district.k12.in.us',
    'alex@lincolnhs.k12.ca.us',
    'jordan@oxford.ac.uk',
    'sam@academy.edu.au',
    'riley@oakridge.school',
  ]) {
    assert.equal(isSchoolEmail(email), true, `expected ${email} to be a school email`)
    assert.equal(isPersonalEmail(email), false, `expected ${email} not to be personal`)
  }
  assert.equal(isSchoolEmail('student@schools.nyc.gov', ['schools.nyc.gov']), true)
})

test('school-email classifier rejects personal/consumer and non-school domains', () => {
  for (const email of [
    'teen@gmail.com',
    'teen@googlemail.com',
    'teen@icloud.com',
    'teen@yahoo.com',
    'teen@outlook.com',
    'teen@hotmail.com',
    'teen@live.com',
    'teen@msn.com',
    'teen@aol.com',
    'teen@me.com',
    'teen@mac.com',
    'teen@proton.me',
    'teen@protonmail.com',
    'teen@pm.me',
    'teen@mail.com',
    'teen@zoho.com',
    'teen@yandex.com',
    'teen@gmx.com',
    'teen@agentmail.to',
    'teen@example.com',
  ]) {
    assert.equal(isSchoolEmail(email), false, `expected ${email} to be rejected as school email`)
    assert.equal(isPersonalEmail(email), true, `expected ${email} to be classified as personal`)
  }
  assert.equal(isSchoolEmail(''), false)
  assert.equal(isSchoolEmail('not-an-email'), false)
})

test('personal emails attempting teen paths or teen role are auto-transferred to Adult', () => {
  assert.equal(isTeenPath('/app/teen/jobs'), true)
  assert.equal(isTeenPath('/app/teen'), true)
  assert.equal(isTeenPath('/app/adult'), false)
  assert.equal(isBusinessPath('/app/business/post-job'), true)
  assert.equal(
    personalEmailTransferPath({ email: 'teen@gmail.com', profileRole: 'teen' }),
    `/app/onboarding?next=${encodeURIComponent('/app/adult')}&transferred=personal_email&message=${encodeURIComponent(PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)}`,
  )
  assert.equal(
    personalEmailTransferPath({
      email: 'owner@gmail.com',
      profileRole: 'adult',
      onboardingCompleted: true,
      accountStatus: 'active',
    }),
    `/app/adult?transferred=personal_email&message=${encodeURIComponent(PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)}`,
  )
  assert.equal(personalEmailTransferPath({ email: 'student@school.edu', profileRole: 'teen' }), null)

  assert.equal(rewriteNextForEmail('/app/teen/jobs', 'teen@gmail.com'), '/app/adult')
  assert.equal(rewriteNextForEmail('/app/teen/jobs', 'teen@icloud.com'), '/app/adult')
  assert.equal(rewriteNextForEmail('/app/teen/jobs', 'teen@agentmail.to'), '/app/adult')
  assert.equal(rewriteNextForEmail('/app/teen/jobs', 'student@district.k12.in.us'), '/app/teen/jobs')
  assert.equal(rewriteNextForEmail('/app/adult/post-job', 'adult@gmail.com'), '/app/adult/post-job')

  const personalTeen = resolveEmailRolePolicy({
    email: 'teen@gmail.com',
    requestedRole: 'teen',
    nextPath: '/app/teen/jobs',
  })
  assert.equal(personalTeen.effectiveRole, 'adult')
  assert.equal(personalTeen.transferredToAdult, true)
  assert.equal(personalTeen.effectiveNext, '/app/adult')
  assert.equal(personalTeen.notice, PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE)

  const schoolTeen = resolveEmailRolePolicy({
    email: 'student@school.edu',
    requestedRole: 'teen',
    nextPath: '/app/teen/jobs',
  })
  assert.equal(schoolTeen.effectiveRole, 'teen')
  assert.equal(schoolTeen.transferredToAdult, false)
  assert.equal(schoolTeen.effectiveNext, '/app/teen/jobs')
  assert.equal(schoolTeen.notice, null)

  const personalAdult = resolveEmailRolePolicy({
    email: 'owner@gmail.com',
    requestedRole: 'adult',
    nextPath: '/app/adult',
  })
  assert.equal(personalAdult.effectiveRole, 'adult')
  assert.equal(personalAdult.transferredToAdult, false)

  const personalGuardian = resolveEmailRolePolicy({
    email: 'parent@icloud.com',
    requestedRole: 'guardian',
    nextPath: '/app/guardian',
  })
  assert.equal(personalGuardian.effectiveRole, 'guardian')
  assert.equal(personalGuardian.transferredToAdult, false)
})

test('server-side proxy, auth guards, callbacks, onboarding, and actions enforce school-email policy', () => {
  const proxy = read('../lib/supabase/proxy.ts')
  const auth = read('../lib/auth.ts')
  const callback = read('../app/auth/callback/route.ts')
  const confirm = read('../app/auth/confirm/route.ts')
  const authActions = read('../app/(auth)/actions.ts')
  const appActions = read('../app/app/actions.ts')
  const onboardingPage = read('../app/app/onboarding/page.tsx')
  const onboardingForm = read('../components/onboarding-form.tsx')
  const adultPage = read('../app/app/adult/page.tsx')
  const businessAlias = read('../app/app/business/[[...path]]/page.tsx')
  const routeAccess = read('../lib/route-access.mjs')

  assert.match(proxy, /isPersonalEmail/)
  assert.match(proxy, /isTeenPath/)
  assert.match(auth, /isPersonalEmail/)
  assert.match(callback, /rewriteNextForEmail/)
  assert.match(confirm, /rewriteNextForEmail/)
  assert.match(authActions, /resolveEmailRolePolicy/)
  assert.match(authActions, /rewriteNextForEmail/)
  assert.match(appActions, /isPersonalEmail/)
  assert.match(onboardingPage, /PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE/)
  assert.match(onboardingPage, /transferred=personal_email/)
  assert.match(onboardingForm, /isPersonalEmail/)
  assert.match(adultPage, /PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE/)
  assert.match(proxy, /personalEmailTransferPath/)
  assert.match(businessAlias, /\/app\/adult/)
  assert.match(routeAccess, /\/app\/business/)
  assert.match(appActions, /age < 18/)
})

test('admin workspace uses dark-premium MORT theme tokens instead of white editorial overrides', () => {
  const adminCss = read('../app/app/admin/admin.module.css')
  const themeCss = read('../app/mort-2-theme.css')
  assert.doesNotMatch(adminCss, /--admin-bg:\s*#fff/i)
  assert.doesNotMatch(adminCss, /background:\s*#fff/i)
  assert.match(adminCss, /var\(--el-1\)/)
  assert.match(themeCss, /#00FF88/)
  assert.match(themeCss, /\.adult-transfer-banner/)
})
