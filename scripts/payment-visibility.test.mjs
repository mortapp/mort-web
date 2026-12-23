import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { paymentVisibilityForRole } from '../lib/payment-visibility.mjs'

const payments = readFileSync(new URL('../app/app/payments/page.tsx', import.meta.url), 'utf8')
const guardian = readFileSync(new URL('../app/app/guardian/page.tsx', import.meta.url), 'utf8')
const guardianPayments = readFileSync(new URL('../app/app/guardian/payments/page.tsx', import.meta.url), 'utf8')
const teenHome = readFileSync(new URL('../app/app/page.tsx', import.meta.url), 'utf8')
const adultHome = readFileSync(new URL('../app/app/adult/page.tsx', import.meta.url), 'utf8')

test('each role has payment visibility without enabling live money movement', () => {
  assert.equal(paymentVisibilityForRole('teen').showLedger, true)
  assert.equal(paymentVisibilityForRole('adult').showPayoutStatus, true)
  assert.equal(paymentVisibilityForRole('guardian').showGuardianAuthorization, true)
  assert.equal(paymentVisibilityForRole('admin').showStaffOperations, true)
  assert.match(payments, /get_my_stripe_payout_status/)
  assert.match(payments, /get_stripe_runtime_status/)
  assert.match(payments, /Live Stripe charges remain off/)
})

test('guardian payment authorization is separate from Guardian Mode', () => {
  assert.match(guardian, /Payment authorization/)
  assert.match(guardian, /not part of Guardian Mode/)
  assert.match(guardianPayments, /Separate from Guardian Mode/)
  assert.match(guardianPayments, /does not give guardians control over teen reward ads/)
  assert.doesNotMatch(guardianPayments, /setTeenPaused/)
})

test('teen and adult dashboards link to payment visibility', () => {
  assert.match(teenHome, /href="\/app\/payments"/)
  assert.match(adultHome, /href="\/app\/payments"/)
})
