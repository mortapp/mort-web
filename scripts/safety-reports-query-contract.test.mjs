import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const ROOTS = ['app', 'lib', 'components']
const SKIP_DIRS = new Set(['mort-2.0-slice-1', 'mort-website-nextjs', 'mortwebpolish', 'node_modules'])

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue
    const path = join(dir, entry)
    const stat = statSync(path)
    if (stat.isDirectory()) walk(path, files)
    else if (/\.(ts|tsx|mjs|js)$/.test(entry)) files.push(path)
  }
  return files
}

test('production web surfaces do not query a nonexistent reports table', () => {
  const files = [
    ...ROOTS.flatMap((root) => walk(root)),
    'page.tsx',
  ]
  const offenders = []
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    if (/from\(['"]reports['"]\)/.test(source)) offenders.push(file)
  }
  assert.deepEqual(offenders, [])
})

test('admin and leftover dashboard reads use safety_reports', () => {
  const admin = readFileSync(new URL('../app/app/admin/page.tsx', import.meta.url), 'utf8')
  const leftover = readFileSync(new URL('../page.tsx', import.meta.url), 'utf8')
  assert.match(admin, /from\('safety_reports'\)/)
  assert.match(leftover, /from\('safety_reports'\)/)
  assert.doesNotMatch(admin, /from\('reports'\)/)
  assert.doesNotMatch(leftover, /from\('reports'\)/)
})
