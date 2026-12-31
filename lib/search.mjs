export function sanitizeJobSearch(value) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[%_,.()"'\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

export function jobSearchFilter(value) {
  const query = sanitizeJobSearch(value)
  if (!query) return null
  return `title.ilike.%${query}%,description.ilike.%${query}%`
}
