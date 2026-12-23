import assert from 'node:assert/strict'
import test from 'node:test'
import { jobSearchFilter, sanitizeJobSearch } from '../lib/search.mjs'

test('job search strips filter-breaking characters and caps length', () => {
  assert.equal(sanitizeJobSearch('dog walking'), 'dog walking')
  assert.equal(sanitizeJobSearch('lawn%,description.ilike.%secret'), 'lawn description ilike secret')
  assert.equal(sanitizeJobSearch('  tutoring  '), 'tutoring')
  assert.equal(sanitizeJobSearch('x'.repeat(120)).length, 80)
  assert.equal(sanitizeJobSearch(null), '')
})

test('job search filter is omitted when the query is empty after sanitizing', () => {
  assert.equal(jobSearchFilter('%%%'), null)
  assert.equal(jobSearchFilter('pets'), 'title.ilike.%pets%,description.ilike.%pets%')
})
