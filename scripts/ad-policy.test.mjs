import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { guardianMayControlTeenRewardAds, webAdDecision } from '../lib/ad-policy.mjs'

const teenHome = readFileSync(new URL('../app/app/page.tsx', import.meta.url), 'utf8')
const adultHome = readFileSync(new URL('../app/app/adult/page.tsx', import.meta.url), 'utf8')
const guardianHome = readFileSync(new URL('../app/app/guardian/page.tsx', import.meta.url), 'utf8')
const profile = readFileSync(new URL('../app/app/profile/page.tsx', import.meta.url), 'utf8')
const shell = readFileSync(new URL('../components/app-shell.tsx', import.meta.url), 'utf8')

test('dashboard home pages never request banner ads for teens or adults', () => {
  assert.equal(webAdDecision({ role: 'teen', age: 15, format: 'banner', placement: 'teen_dashboard_home' }).canRequest, false)
  assert.equal(webAdDecision({ role: 'adult', age: 32, format: 'banner', placement: 'adult_dashboard_home' }).canRequest, false)
  for (const source of [teenHome, adultHome, guardianHome, shell]) {
    assert.doesNotMatch(source, /banner.?ad|rewarded.?ad|AdMob|google_mobile_ads/i)
  }
})

test('teens never receive rewarded-ad requests and guardians cannot control them', () => {
  const teenReward = webAdDecision({ role: 'teen', age: 16, format: 'rewarded', placement: 'profile' })
  assert.equal(teenReward.canRequest, false)
  assert.match(teenReward.reason, /Teens must not receive rewarded-ad requests/)
  assert.equal(webAdDecision({ role: 'teen', age: null, format: 'rewarded', placement: 'profile' }).canRequest, false)
  assert.equal(guardianMayControlTeenRewardAds(), false)
  assert.equal(webAdDecision({
    role: 'guardian',
    age: 40,
    format: 'rewarded',
    placement: 'profile',
    guardianControllingTeenRewards: true,
  }).canRequest, false)
})

test('adult personalized ads stay enabled with an opt-out', () => {
  const enabled = webAdDecision({ role: 'adult', age: 29, format: 'banner', placement: 'adult_jobs_feed', personalizedOptOut: false })
  assert.equal(enabled.canRequest, true)
  assert.equal(enabled.personalized, true)
  const optedOut = webAdDecision({ role: 'adult', age: 29, format: 'banner', placement: 'adult_jobs_feed', personalizedOptOut: true })
  assert.equal(optedOut.canRequest, true)
  assert.equal(optedOut.personalized, false)
  assert.match(profile, /Allow personalized ads/)
  assert.match(profile, /saveAdultAdPreference/)
})
