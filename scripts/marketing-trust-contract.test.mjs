import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const homepage = await readFile(new URL('../components/mort-marketing-home.tsx', import.meta.url), 'utf8')

test('homepage app previews are labeled sample data and never auto-submit', () => {
  assert.match(homepage, /Illustrative preview · sample data/)
  assert.match(homepage, /Sample poster · example only/)
  assert.match(homepage, /Replay sample interaction/)
  assert.doesNotMatch(homepage, /setTimeout\(runApply,\s*1200\)/)
})

test('homepage help control is clearly identified as a non-contacting demo', () => {
  assert.match(homepage, /Demo only · No alert is sent/)
  assert.match(homepage, /Try demo hold/)
  assert.match(homepage, /Demo complete\. No alert was sent\./)
  assert.doesNotMatch(homepage, /Hold for help/)
})

test('homepage safety copy describes implemented trust gates without unsupported PIN promises', () => {
  assert.match(homepage, /Adult accounts must be approved before they can post tasks or contact teens/)
  assert.match(homepage, /authorized MORT reviewers, not shown on public profiles/)
  assert.match(homepage, /active, teen-consented connection/)
  assert.match(homepage, /Messaging opens for accepted applications/)
  assert.match(homepage, /scheduled safety check-ins/)
  assert.doesNotMatch(homepage, /Start and finish PINs/)
})
