import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions } from '@/components/ui'
export const dynamic = 'force-dynamic'

export default async function TicketDetail({ params }: { params: Promise<{ id: string }> }) {
  await params
  await requireUser()
  return (
    <>
      <PageHeaderWithActions title="Support" eyebrow="Ticket unavailable">
        <Link href="/app/support" className="btn ghost sm">← Support</Link>
      </PageHeaderWithActions>
      <div className="warning-box" role="status">
        In-app ticket history is unavailable until the production support schema and its access policies are reconciled. Contact <a href="mailto:support@mortapp.org">support@mortapp.org</a>.
      </div>
    </>
  )
}
