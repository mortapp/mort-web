import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const BUSINESS_ALIASES: Record<string, string> = {
  '': '/app/adult',
  'post-job': '/app/adult/post-job',
  jobs: '/app/adult/jobs',
  applications: '/app/adult/applications',
  assignments: '/app/adult/assignments',
  reviews: '/app/adult/reviews',
}

export default async function BusinessAlias({ params }: { params: Promise<{ path?: string[] }> }) {
  await requireRole(['adult', 'admin'])
  const { path = [] } = await params
  if (path[0] === 'jobs' && path[1]) redirect(`/app/adult/jobs/${encodeURIComponent(path[1])}`)
  redirect(BUSINESS_ALIASES[path.join('/')] || '/app/adult')
}
