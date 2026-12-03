import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions } from '@/components/ui'
import { Toast } from '@/components/toast'
export const dynamic = 'force-dynamic'

export default async function Support({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  await requireUser()

  return (
    <>
      <PageHeaderWithActions
        title="Support"
        eyebrow="We're here to help"
        description="Safety issues are always reviewed first. For emergencies, contact local emergency services."
      />
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />
      <div className="card">
        <h3>Contact MORT support</h3>
        <div className="warning-box" role="status" style={{ marginTop: 12 }}>
          In-app support tickets are temporarily unavailable while the production support database is reconciled.
        </div>
        <p style={{ marginTop: 12 }}>
          Email <a href="mailto:support@mortapp.org">support@mortapp.org</a> for account or general support.
          For an immediate safety concern, use the <Link href="/app/safety">Safety Center</Link>.
          For emergencies, contact local emergency services.
        </p>
      </div>
    </>
  )
}
