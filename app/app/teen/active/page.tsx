import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, Status, EmptyState, CategoryPill } from '@/components/ui'
import { ProofUpload } from '@/components/proof-upload'
import { PROOF_BUCKET } from '@/lib/mort'
import { Toast } from '@/components/toast'
import { listMyJobApplications } from '@/lib/my-applications'
export const dynamic = 'force-dynamic'

function progressFor(status: string | undefined) {
  if (status === 'completed') return { step: 3, label: 'Completed', detail: 'The job is marked complete.', showSteps: true }
  if (status === 'in_progress') return { step: 2, label: 'In progress', detail: 'The job is underway. Follow the agreed plan and use your scheduled check-ins.', showSteps: true }
  if (status === 'cancelled') return { step: 1, label: 'Cancelled', detail: 'This job was cancelled. Do not begin or travel for this job; contact MORT support if you need help.', showSteps: false }
  if (status === 'filled' || status === 'open') return { step: 1, label: 'Accepted', detail: 'Your application was accepted. The job has not been marked in progress yet.', showSteps: true }
  return { step: 1, label: 'Status unavailable', detail: 'MORT could not confirm this job status. Check the Safety Center and contact support before taking any next steps.', showSteps: false }
}

export default async function Active({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  const { supabase } = await requireRole(['teen'])
  const listed = await listMyJobApplications(supabase)
  const appsError = listed.error
  const apps = listed.applications.filter((application) => application.status === 'accepted')

  const appIds = apps.map((a) => a.id)
  const { data: proofRows } = appIds.length
    ? await supabase.from('proof_uploads').select('*').in('application_id', appIds).order('created_at', { ascending: false })
    : { data: [] as any[] }

  let storageIssue: string | null = null
  const proofByApp: Record<string, any[]> = {}
  for (const p of proofRows || []) {
    if (!proofByApp[p.application_id]) proofByApp[p.application_id] = []
    proofByApp[p.application_id].push(p)
  }

  const signedUrls: Record<string, string> = {}
  if (proofRows && proofRows.length) {
    for (const p of proofRows) {
      try {
        const { data, error } = await supabase.storage.from(PROOF_BUCKET).createSignedUrl(p.storage_path, 3600)
        if (error) { storageIssue = error.message; continue }
        if (data?.signedUrl) signedUrls[p.id] = data.signedUrl
      } catch (e: any) {
        storageIssue = e?.message || 'Could not load proof files.'
      }
    }
  }

  return (
    <>
      <PageHeaderWithActions
        title="Active jobs"
        eyebrow="Your job progress"
        description="See what stage each accepted job is at, open your safety check-ins, and manage proof for work in progress."
      >
        <Link href="/app/safety" className="btn primary">Open Safety Center</Link>
      </PageHeaderWithActions>

      <Toast message={sp?.message} />
      {appsError && <div className="warning-box" role="alert" style={{ marginBottom: 16 }}>Active jobs could not be loaded. Refresh and try again.</div>}
      {storageIssue && (
        <div className="warning-box" style={{ marginBottom: 20 }}>
          <strong>Proof storage isn&apos;t fully set up</strong>
          <p style={{ marginTop: 6, fontSize: 13 }}>{storageIssue} Ask your MORT admin to finish the Supabase Storage setup (bucket: <code>{PROOF_BUCKET}</code>).</p>
        </div>
      )}

      {!appsError && !apps.length ? (
        <EmptyState icon="⚙️" title="No active jobs" text="Accepted jobs show here. When an adult accepts your application, you can track the job here." href="/app/teen/jobs" action="Browse jobs" />
      ) : appsError ? null : (
        <div className="grid two" style={{ alignItems: 'start', gap: 16 }}>
          {apps.map((a: any) => {
            const progress = progressFor(a.jobs?.status)
            const proof = proofByApp[a.id] || []
            return (
              <section className="card" key={a.id} aria-labelledby={`active-job-${a.id}`} style={{ display: 'grid', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <h3 id={`active-job-${a.id}`} style={{ marginBottom: 6 }}>{a.jobs?.title || 'Accepted job'}</h3>
                    <CategoryPill category={a.jobs?.category} />
                    <p style={{ color: 'var(--muted2)', fontSize: 13, marginTop: 8 }}>
                      {[a.jobs?.city, a.jobs?.region].filter(Boolean).join(', ') || 'Location details in MORT'}
                    </p>
                  </div>
                  <Status value={progress.label} />
                </div>

                <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 14 }}>
                  {progress.showSteps && (
                    <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
                      <strong>Job progress</strong>
                      <span style={{ color: 'var(--muted2)', fontSize: 12 }}>Step {progress.step} of 3</span>
                    </div>
                    <ol aria-label="Job progress" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, listStyle: 'none', padding: 0, margin: '0 0 12px' }}>
                      {['Accepted', 'In progress', 'Completed'].map((label, index) => {
                        const reached = index < progress.step
                        const current = index === progress.step - 1
                        return (
                          <li key={label} aria-current={current ? 'step' : undefined} style={{ borderTop: `4px solid ${reached ? 'var(--primary)' : 'var(--line)'}`, paddingTop: 8, color: current ? 'var(--text)' : 'var(--muted2)', fontSize: 12, fontWeight: current ? 750 : 550 }}>
                            {label}
                          </li>
                        )
                      })}
                    </ol>
  
                    </>
                  )}
                  <p style={{ color: 'var(--muted2)', fontSize: 13 }}>{progress.detail}</p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Link href="/app/safety" className="btn ghost sm">Safety check-ins</Link>
                  <Link href="/app/teen/applications" className="btn ghost sm">Application details</Link>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <h4>Proof on file</h4>
                    <span style={{ color: 'var(--muted2)', fontSize: 12 }}>{proof.length} item{proof.length === 1 ? '' : 's'}</span>
                  </div>
                  {!proof.length ? (
                    <p style={{ fontSize: 13, color: 'var(--muted2)' }}>No proof uploaded yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {proof.map((p: any) => (
                        <div key={p.id} style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, border: '1px solid var(--line)', borderRadius: 10, padding: '8px 10px' }}>
                          <span style={{ color: 'var(--muted2)' }}>{p.note || 'Proof file'} · {new Date(p.created_at).toLocaleDateString()}</span>
                          {signedUrls[p.id]
                            ? <a href={signedUrls[p.id]} target="_blank" rel="noreferrer" className="btn sm ghost">View</a>
                            : <span className="status muted">Unavailable</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {a.jobs?.status === 'in_progress' ? (
                  <ProofUpload applicationId={a.id} />
                ) : a.jobs?.status === 'completed' ? (
                  <p style={{ fontSize: 13, color: 'var(--muted2)' }}>This job is marked complete. Your proof history remains available above.</p>
                ) : (
                  <p style={{ fontSize: 13, color: 'var(--muted2)' }}>Proof upload becomes available when the job is marked in progress.</p>
                )}
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
