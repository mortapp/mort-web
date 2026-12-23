import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, Status, MetricCard, AdminReviewCard } from '@/components/ui'
import { CountUp } from '@/components/count-up'
import { LocalTabs } from '@/components/local-tabs'
import { reviewRoleRequest, reviewVerificationCase, updateReportStatus } from './actions'
import { SubmitButton } from '@/components/submit-button'
import { PROOF_BUCKET } from '@/lib/mort'
import { Toast } from '@/components/toast'
import styles from './admin.module.css'
export const dynamic = 'force-dynamic'

export default async function Admin({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  const { supabase } = await requireRole(['admin'])
  // Report-review mutations remain gated until the audited database RPC is deployed.
  const reportReviewEnabled = process.env.MORT_ADMIN_REPORT_REVIEW_ENABLED === 'true'

  const [
    { data: verifications, error: verificationsError },
    { data: reports, error: reportsError },
    { data: users, error: usersError },
    { data: roleRequests, error: roleRequestsError },
    { count: jobsCount, error: jobsError },
    { data: needsHelpPings, error: safetyPingsError },
    { data: proofUploads, error: proofError },
    { data: disputedApps, error: disputesError },
    { data: flaggedMessages, error: flaggedError },
  ] = await Promise.all([
    supabase.from('verification_cases').select('id,user_id,verification_type,status,evidence_path,submitted_at,reviewed_at,reviewer_note').order('created_at', { ascending: false }).limit(50),
    supabase.from('safety_reports').select('id,reporter_id,reported_user_id,category,description,status,severity,immediate_danger,created_at,assigned_to').order('created_at', { ascending: false }).limit(50),
    // Emails live in auth.users (not client-readable); the admin-gated
    // RPC returns profiles joined with their account email.
    supabase.rpc('mort_admin_list_users_v1'),
    supabase.from('role_requests').select('id,user_id,requested_role,status,submitted_at').eq('status', 'pending').order('submitted_at', { ascending: false }).limit(100),
    supabase.from('jobs').select('id', { count: 'exact', head: true }),
    supabase.from('safety_pings').select('*').eq('status', 'needs_help').order('created_at', { ascending: false }).limit(10),
    supabase.from('proof_uploads').select('*').order('created_at', { ascending: false }).limit(20),
    supabase.from('job_applications').select('id, status, updated_at, jobs(title), profiles!job_applications_applicant_id_fkey(display_name)').eq('status', 'disputed').order('updated_at', { ascending: false }).limit(50),
    supabase.from('messages').select('id, conversation_id, body, created_at, moderation_status').eq('moderation_status', 'flagged').order('created_at', { ascending: false }).limit(30),
  ])

  const signedUrls: Record<string, string> = {}
  let proofStorageIssue: string | null = proofError?.message || null
  if (proofUploads?.length) {
    for (const p of proofUploads) {
      try {
        const { data, error } = await supabase.storage.from(PROOF_BUCKET).createSignedUrl(p.storage_path, 3600)
        if (error) { proofStorageIssue = error.message; continue }
        if (data?.signedUrl) signedUrls[p.id] = data.signedUrl
      } catch (e: any) {
        proofStorageIssue = e?.message || 'Could not load proof files.'
      }
    }
  }

  const openReports = (reports || []).filter((r: any) => r.status === 'open').length
  const pendingVerifications = (verifications || []).filter((c: any) => ['pending', 'needs_review'].includes(c.status)).length

  const evidenceUrls: Record<string, string> = {}
  for (const c of verifications || []) {
    if (!c.evidence_path) continue
    const { data } = await supabase.storage.from('verification-evidence').createSignedUrl(c.evidence_path, 300)
    if (data?.signedUrl) evidenceUrls[c.id] = data.signedUrl
  }

  const verificationsContent = (
    <div className="grid two">
      {verificationsError && <div className="warning-box" role="alert">Verification cases could not be loaded. Refresh and try again.</div>}
      {!verificationsError && !verifications?.length && <p style={{ fontSize: 13 }}>No verification submissions yet.</p>}
      {(verifications || []).map((c: any) => (
        <AdminReviewCard key={c.id} icon="✅" iconColor="blue" title={c.verification_type === 'school_id' ? 'Teen school ID' : 'Adult government ID'} subtitle={`user ${(c.user_id || '').slice(0, 8)}…`} meta={c.submitted_at ? `submitted ${new Date(c.submitted_at).toLocaleString()}` : undefined} status={c.status}>
          {evidenceUrls[c.id] && (
            <p style={{ marginTop: 8, fontSize: 13 }}><a href={evidenceUrls[c.id]} target="_blank" rel="noreferrer noopener">Open evidence (link expires in 5 minutes)</a></p>
          )}
          {['pending', 'needs_review'].includes(c.status) && (
            <form action={reviewVerificationCase} className="row-actions" style={{ marginTop: 12 }}>
              <input type="hidden" name="case_id" value={c.id} />
              <label className="small" htmlFor={`reviewer-note-${c.id}`}>Internal reviewer note (staff only)</label>
              <textarea id={`reviewer-note-${c.id}`} name="note" placeholder="Private staff note (optional)" maxLength={500} rows={2} style={{ width: '100%', marginBottom: 8 }} />
              <label className="small" htmlFor={`applicant-message-${c.id}`}>Message for applicant {['pending', 'needs_review'].includes(c.status) ? '(required if rejecting)' : '(optional)'}</label>
              <textarea id={`applicant-message-${c.id}`} name="applicant_message" placeholder="Explain the next step in clear, respectful language" maxLength={500} rows={3} style={{ width: '100%', marginBottom: 8 }} />
              <p className="muted" style={{ marginBottom: 8, fontSize: 11 }}>This message appears in the user’s private verification receipt. Do not include sensitive internal details.</p>
              <SubmitButton name="status" value="verified" size="sm" pendingLabel="Approving…">Approve</SubmitButton>
              <SubmitButton name="status" value="needs_review" variant="ghost" size="sm" pendingLabel="…">Needs review</SubmitButton>
              <SubmitButton name="status" value="rejected" variant="danger" size="sm" pendingLabel="Rejecting…">Reject</SubmitButton>
            </form>
          )}
        </AdminReviewCard>
      ))}
    </div>
  )

  const reportsContent = (
    <div className="grid two">
      {reportsError && <div className="warning-box" role="alert">Reports could not be loaded. Refresh and try again.</div>}
      {!reportsError && !reports?.length && <p style={{ fontSize: 13 }}>No reports filed.</p>}
      {!reportReviewEnabled && !reportsError && !!reports?.length && <div className="warning-box" role="status" style={{ marginBottom: 12 }}>Report-review controls are disabled until the audited database migration is deployed and MORT_ADMIN_REPORT_REVIEW_ENABLED is enabled.</div>}
      {reportReviewEnabled && !reportsError && !!reports?.length && <div className="warning-box" role="status" style={{ marginBottom: 12 }}>Every status or severity change requires a staff reason and is written to the audit log.</div>}
      {(reports || []).map((r: any) => (
        <AdminReviewCard key={r.id} icon="⚠️" iconColor="yellow" title={r.category} subtitle={r.description} meta={`reporter ${(r.reporter_id || '').slice(0, 8)}…`} status={r.status}>
          <p className="muted" style={{ marginTop: 10 }}>Severity: {r.severity} · Immediate danger: {r.immediate_danger ? 'Yes' : 'No'}.</p>
          {reportReviewEnabled ? (
            <form action={updateReportStatus} className="row-actions" style={{ marginTop: 12 }}>
              <input type="hidden" name="report_id" value={r.id} />
              <div className="grid two" style={{ gap: 10 }}>
                <div>
                  <label className="small" htmlFor={`report-status-${r.id}`}>Status</label>
                  <select id={`report-status-${r.id}`} name="status" defaultValue={r.status} required>
                    <option value="open">Open</option>
                    <option value="triaged">Triaged</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                    <option value="dismissed">Dismissed</option>
                  </select>
                </div>
                <div>
                  <label className="small" htmlFor={`report-severity-${r.id}`}>Severity</label>
                  <select id={`report-severity-${r.id}`} name="severity" defaultValue={r.severity} required>
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <label className="small" htmlFor={`report-reason-${r.id}`}>Staff decision reason (required)</label>
              <textarea id={`report-reason-${r.id}`} name="reason" minLength={10} maxLength={1000} rows={2} required placeholder="Explain the moderation decision for the audit log." style={{ width: '100%', marginBottom: 8 }} />
              <SubmitButton>Save report review</SubmitButton>
            </form>
          ) : <p className="muted" style={{ marginTop: 10 }}>Staff status changes are temporarily disabled.</p>}
        </AdminReviewCard>
      ))}
    </div>
  )

  const proofContent = (
    <>
      {proofStorageIssue && (
        <div className="warning-box" style={{ marginBottom: 16 }}>
          <strong>⚠️ Storage note</strong>
          <p style={{ marginTop: 6, fontSize: 13 }}>{proofStorageIssue}</p>
        </div>
      )}
      {!proofUploads?.length ? (
        <p style={{ fontSize: 13 }}>No proof uploaded yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Application</th><th>Uploaded by</th><th>Note</th><th>When</th><th></th></tr></thead>
            <tbody>
              {proofUploads.map((p: any) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.application_id?.slice(0, 8)}…</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.uploaded_by?.slice(0, 8)}…</td>
                  <td>{p.note || '—'}</td>
                  <td style={{ fontSize: 12 }}>{new Date(p.created_at).toLocaleString()}</td>
                  <td>{signedUrls[p.id] ? <a href={signedUrls[p.id]} target="_blank" rel="noreferrer" className="btn sm ghost">View</a> : <span className="status muted">Unavailable</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )

  const ticketsContent = (
    <div className="warning-box" role="status">
      <strong>Support inbox is not configured</strong>
      <p style={{ marginTop: 6, fontSize: 13 }}>No support-table query is attempted. The production support schema is not deployed. Users can email <a href="mailto:support@mortapp.org">support@mortapp.org</a> or use Safety Center.</p>
    </div>
  )

  const disputesContent = (
    <div className="grid two">
      {disputesError && <div className="warning-box" role="alert">Disputed applications could not be loaded. Refresh and try again.</div>}
      {!disputesError && !disputedApps?.length && <p style={{ fontSize: 13 }}>No disputed applications are visible to this staff account.</p>}
      {(disputedApps || []).map((application: any) => (
        <AdminReviewCard key={application.id} icon="⚖️" iconColor="yellow" title={application.jobs?.title || 'Disputed application'} subtitle={application.profiles?.display_name || 'Applicant'} meta={application.updated_at ? `updated ${new Date(application.updated_at).toLocaleString()}` : undefined} status={application.status}>
          <p className="muted" style={{ marginTop: 10 }}>Read-only: dispute resolution stays with the backend workflow. This dashboard does not change application status.</p>
        </AdminReviewCard>
      ))}
    </div>
  )

  const moderationContent = (
    <div className="grid two">
      {flaggedError && <div className="warning-box" role="alert">Flagged messages could not be loaded. Refresh and try again.</div>}
      {!flaggedError && !flaggedMessages?.length && <p style={{ fontSize: 13 }}>No flagged messages are visible to this staff account.</p>}
      {(flaggedMessages || []).map((message: any) => (
        <AdminReviewCard key={message.id} icon="🛡️" iconColor="yellow" title="Flagged message" subtitle={message.body} meta={message.created_at ? new Date(message.created_at).toLocaleString() : undefined} status={message.moderation_status}>
          <p className="muted" style={{ marginTop: 10 }}>Conversation {String(message.conversation_id || '').slice(0, 8)}… Message removal is not offered until a staff moderation RPC is confirmed.</p>
        </AdminReviewCard>
      ))}
    </div>
  )

  const userList = Array.isArray(users) ? users : []
  const pendingRoleRequests = roleRequests || []
  const requestsByUser = new Map<string, any>()
  for (const request of pendingRoleRequests) {
    if (!requestsByUser.has(request.user_id)) requestsByUser.set(request.user_id, request)
  }
  const usersContent = (
    <div className="table-wrap">
      {!Array.isArray(users) && (
        <div className="warning-box" style={{ marginBottom: 16 }}>
          <strong>⚠️ User directory unavailable</strong>
          <p style={{ marginTop: 6, fontSize: 13 }}>
          {usersError?.message || (users?.code === 'admin_required'
              ? 'Your account does not have the admin role required to view the user directory.'
              : 'The admin user directory could not be loaded.')}
          </p>
        </div>
      )}
      {roleRequestsError && (
        <div className="warning-box" role="alert" style={{ marginBottom: 16 }}>
          Pending activation requests could not be loaded. Refresh and try again; no approval or rejection actions are available until the queue loads.
        </div>
      )}
      <table className="table">
        <thead>
          <tr><th>User</th><th>Role</th><th>Account status</th><th>Activation request</th></tr>
        </thead>
        <tbody>
          {userList.map((user: any) => {
            const request = requestsByUser.get(user.id)
            return (
              <tr key={user.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar-tile sm muted">{(user?.display_name || '?').charAt(0).toUpperCase()}</div>
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{user?.display_name || 'Unnamed account'}</div>
                      <p className="small" style={{ fontFamily: 'monospace', textTransform: 'none', letterSpacing: 0 }}>{user?.email || user.id}</p>
                    </div>
                  </div>
                </td>
                <td>{user.role}</td>
                <td><Status value={user.account_status} /></td>
                <td>
                  {roleRequestsError ? <span className="muted">Request queue unavailable</span> : request ? (
                    <div>
                      <p className="small" style={{ marginBottom: 6 }}>Requested role: {request.requested_role} · submitted {request.submitted_at ? new Date(request.submitted_at).toLocaleString() : 'time unavailable'}</p>
                      <form action={reviewRoleRequest} className="row-actions">
                        <input type="hidden" name="request_id" value={request.id} />
                        <input name="review_note" placeholder="Rejection reason (required for reject)" maxLength={500} aria-label={`Review note for ${user?.display_name || user.id}`} />
                        <SubmitButton name="decision" value="approve" variant="ghost" size="sm" pendingLabel="Approving…">Approve</SubmitButton>
                        <SubmitButton name="decision" value="reject" variant="danger" size="sm" pendingLabel="Rejecting…">Reject</SubmitButton>
                      </form>
                    </div>
                  ) : user.account_status === 'pending' ? <span className="muted">No pending activation request</span> : <span className="muted">No action</span>}
                </td>
              </tr>
            )
          })}
          {!usersError && userList.length === 0 && (
            <tr><td colSpan={4}>No users to display.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )

  return (
    <div className={`${styles.dashboard} mort-admin-dashboard`}>
      <PageHeaderWithActions title="Staff dashboard" eyebrow="Administration" description="Review users, verification, reports, disputes, flagged messages, and proof. Support stays closed until its database schema is deployed." />
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />
      {safetyPingsError && <div className="warning-box" role="alert" style={{ marginBottom: 16 }}>Safety pings could not be loaded; the dashboard may be incomplete.</div>}

      {needsHelpPings && needsHelpPings.length > 0 && (
        <div className="sos-card" style={{ marginBottom: 24, textAlign: 'left' }}>
          <h3 style={{ color: 'var(--danger)', marginBottom: 10 }}>🚨 Active &quot;needs help&quot; safety pings</h3>
          {needsHelpPings.map((p: any) => (
            <div key={p.id} style={{ fontSize: 13, marginBottom: 6, fontFamily: 'monospace' }}>
              teen {p.teen_id.slice(0, 8)}… · {new Date(p.created_at).toLocaleString()} {p.note ? `— ${p.note}` : ''}
            </div>
          ))}
        </div>
      )}

      <div className="stats">
        <MetricCard icon="✅" label="Pending verifications" value={verificationsError ? '—' : <CountUp value={pendingVerifications} />} color={pendingVerifications ? 'var(--warning)' : undefined} />
        <MetricCard icon="⚠️" label="Open reports" value={reportsError ? '—' : <CountUp value={openReports} />} color={openReports ? 'var(--danger)' : undefined} />
        <MetricCard icon="🎧" label="Open tickets" value="—" />
        <MetricCard icon="💼" label="Jobs" value={jobsError ? '—' : <CountUp value={jobsCount || 0} />} />
      </div>

      <LocalTabs
        tabs={[
          { key: 'verifications', label: 'Verifications', icon: '✅', badge: pendingVerifications, content: verificationsContent },
          { key: 'reports', label: 'Reports', icon: '⚠️', badge: openReports, content: reportsContent },
          { key: 'disputes', label: 'Disputes', icon: '⚖️', badge: disputedApps?.length || 0, content: disputesContent },
          { key: 'moderation', label: 'Moderation', icon: '🛡️', badge: flaggedMessages?.length || 0, content: moderationContent },
          { key: 'proof', label: 'Proof review', icon: '📸', content: proofContent },
          { key: 'tickets', label: 'Support', icon: '🎧', content: ticketsContent },
          { key: 'users', label: 'Users', icon: '👤', badge: pendingRoleRequests.length, content: usersContent },
        ]}
      />
    </div>
  )
}
