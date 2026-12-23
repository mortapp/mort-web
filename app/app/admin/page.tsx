import { requireRole } from '@/lib/auth'
import { PageHeaderWithActions, Status, MetricCard, AdminReviewCard } from '@/components/ui'
import { CountUp } from '@/components/count-up'
import { LocalTabs } from '@/components/local-tabs'
import { moderateMessage, replyToSupportTicket, restoreAccountStatus, reviewJob, reviewPaymentDispute, reviewRoleRequest, reviewVerificationCase, staffReviewProof, updateReportStatus, updateSupportTicketStatus } from './actions'
import { SubmitButton } from '@/components/submit-button'
import { PROOF_BUCKET } from '@/lib/mort'
import { Toast } from '@/components/toast'
import styles from './admin.module.css'
export const dynamic = 'force-dynamic'

export default async function Admin({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  const { supabase } = await requireRole(['admin'])

  const [
    { data: verifications, error: verificationsError },
    { data: reports, error: reportsError },
    { data: users, error: usersError },
    { data: roleRequests, error: roleRequestsError },
    { count: jobsCount, error: jobsError },
    { data: needsHelpPings, error: safetyPingsError },
    { data: proofUploads, error: proofError },
    { data: disputedApps, error: disputesError },
    { data: paymentDisputes, error: paymentDisputesError },
    { data: moderationQueue, error: flaggedError },
    { data: supportQueue, error: supportQueueError },
    { data: stripeRuntime },
    { data: reviewJobs, error: reviewJobsError },
    { data: incidents, error: incidentsError },
    { data: auditLogs, error: auditLogsError },
  ] = await Promise.all([
    supabase.from('verification_cases').select('id,user_id,verification_type,status,evidence_path,submitted_at,reviewed_at,reviewer_note').order('created_at', { ascending: false }).limit(50),
    supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.rpc('mort_admin_list_users_v1'),
    supabase.from('role_requests').select('id,user_id,requested_role,status,submitted_at').eq('status', 'pending').order('submitted_at', { ascending: false }).limit(100),
    supabase.from('jobs').select('id', { count: 'exact', head: true }),
    supabase.from('safety_pings').select('*').eq('status', 'needs_help').order('created_at', { ascending: false }).limit(10),
    supabase.from('proof_uploads').select('*').order('created_at', { ascending: false }).limit(20),
    supabase.from('job_applications').select('id, status, updated_at, jobs(title), profiles!job_applications_applicant_id_fkey(display_name)').eq('status', 'disputed').order('updated_at', { ascending: false }).limit(50),
    supabase.from('payment_disputes').select('id, status, created_at, obligation_id').order('created_at', { ascending: false }).limit(50),
    supabase.rpc('list_message_moderation_queue', { p_limit: 30 }),
    supabase.rpc('support_staff_list_queue', { p_status: null, p_unassigned_only: false, p_limit: 50 }),
    supabase.rpc('get_stripe_runtime_status'),
    supabase.from('jobs').select('id, title, status, city, region, created_at, poster_id').in('status', ['pending_review', 'pending', 'submitted']).order('created_at', { ascending: false }).limit(50),
    supabase.from('incident_cases').select('id, status, created_at, summary').order('created_at', { ascending: false }).limit(30),
    supabase.from('admin_action_logs').select('id, action, created_at, actor_id, target_id').order('created_at', { ascending: false }).limit(30),
  ])

  const flaggedMessages = Array.isArray(moderationQueue?.items) ? moderationQueue.items : []
  const supportTickets = Array.isArray(supportQueue) ? supportQueue : (Array.isArray(supportQueue?.items) ? supportQueue.items : [])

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
      {(reports || []).map((r: any) => (
        <AdminReviewCard key={r.id} icon="⚠️" iconColor="yellow" title={r.reason} subtitle={r.details} meta={`reporter ${(r.reporter_id || '').slice(0, 8)}…`} status={r.status}>
          {['open', 'reviewing'].includes(r.status) ? (
            <form action={updateReportStatus} className="row-actions" style={{ marginTop: 12 }}>
              <input type="hidden" name="report_id" value={r.id} />
              <label className="small" htmlFor={`report-reason-${r.id}`}>Decision reason (required, 10–500 characters)</label>
              <textarea id={`report-reason-${r.id}`} name="reason" required minLength={10} maxLength={500} rows={2} style={{ width: '100%', marginBottom: 8 }} />
              <SubmitButton name="status" value="reviewing" size="sm" pendingLabel="Saving…">Mark reviewing</SubmitButton>
              <SubmitButton name="status" value="resolved" variant="ghost" size="sm" pendingLabel="Saving…">Resolve</SubmitButton>
              <SubmitButton name="status" value="dismissed" variant="danger" size="sm" pendingLabel="Saving…">Dismiss</SubmitButton>
            </form>
          ) : (
            <p className="muted" style={{ marginTop: 10 }}>This report is already {r.status}.</p>
          )}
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
                  <td>
                    {signedUrls[p.id] ? <a href={signedUrls[p.id]} target="_blank" rel="noreferrer" className="btn sm ghost">View</a> : <span className="status muted">Unavailable</span>}
                    <form action={staffReviewProof} className="row-actions" style={{ marginTop: 8 }}>
                      <input type="hidden" name="proof_id" value={p.id} />
                      <input name="note" maxLength={500} placeholder="Review note" />
                      <SubmitButton name="action" value="approve" size="sm" pendingLabel="Saving…">Approve</SubmitButton>
                      <SubmitButton name="action" value="reject" variant="danger" size="sm" pendingLabel="Saving…">Reject</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )

  const ticketsContent = (
    <div className="grid two">
      {supportQueueError && (
        <div className="warning-box" role="status">
          <strong>Support inbox is not configured</strong>
          <p style={{ marginTop: 6, fontSize: 13 }}>No support-table query is attempted. Staff support RPCs did not return a queue. Users can email <a href="mailto:support@mortapp.org">support@mortapp.org</a> or use Safety Center.</p>
        </div>
      )}
      {!supportQueueError && !supportTickets.length && <p style={{ fontSize: 13 }}>No support tickets are visible to this staff account.</p>}
      {supportTickets.map((ticket: any) => (
        <AdminReviewCard key={ticket.id} icon="🎧" iconColor="blue" title={ticket.subject || 'Support ticket'} subtitle={ticket.case_number || ticket.id} meta={ticket.updated_at ? new Date(ticket.updated_at).toLocaleString() : undefined} status={ticket.status}>
          <form action={replyToSupportTicket} className="row-actions" style={{ marginTop: 12 }}>
            <input type="hidden" name="ticket_id" value={ticket.id} />
            <textarea name="message" required minLength={2} maxLength={4000} rows={2} placeholder="Staff reply" style={{ width: '100%', marginBottom: 8 }} />
            <SubmitButton size="sm" pendingLabel="Sending…">Send reply</SubmitButton>
          </form>
          <form action={updateSupportTicketStatus} className="row-actions" style={{ marginTop: 8 }}>
            <input type="hidden" name="ticket_id" value={ticket.id} />
            <input name="reason" maxLength={500} placeholder="Status reason (optional)" />
            <SubmitButton name="status" value="resolved" size="sm" pendingLabel="Saving…">Resolve</SubmitButton>
            <SubmitButton name="status" value="closed" variant="ghost" size="sm" pendingLabel="Saving…">Close</SubmitButton>
          </form>
        </AdminReviewCard>
      ))}
    </div>
  )

  const disputesContent = (
    <div className="grid two">
      {paymentDisputesError && <div className="warning-box" role="alert">Payment disputes could not be loaded. Refresh and try again.</div>}
      {disputesError && <div className="warning-box" role="alert">Disputed applications could not be loaded. Refresh and try again.</div>}
      {!paymentDisputesError && !paymentDisputes?.length && !disputedApps?.length && (
        <p style={{ fontSize: 13 }}>No payment disputes or disputed applications are visible to this staff account.</p>
      )}
      {(paymentDisputes || []).map((dispute: any) => (
        <AdminReviewCard key={dispute.id} icon="⚖️" iconColor="yellow" title="Payment dispute" subtitle={dispute.obligation_id ? `obligation ${String(dispute.obligation_id).slice(0, 8)}…` : dispute.id} meta={dispute.created_at ? new Date(dispute.created_at).toLocaleString() : undefined} status={dispute.status}>
          <form action={reviewPaymentDispute} className="row-actions" style={{ marginTop: 12 }}>
            <input type="hidden" name="dispute_id" value={dispute.id} />
            <label className="small" htmlFor={`dispute-rationale-${dispute.id}`}>Rationale (required, at least 20 characters)</label>
            <textarea id={`dispute-rationale-${dispute.id}`} name="rationale" required minLength={20} maxLength={4000} rows={3} style={{ width: '100%', marginBottom: 8 }} />
            <label className="small" htmlFor={`dispute-amount-${dispute.id}`}>Recommended amount in cents (required for partial payment)</label>
            <input id={`dispute-amount-${dispute.id}`} name="recommended_amount_cents" inputMode="numeric" style={{ width: '100%', marginBottom: 8 }} />
            <SubmitButton name="decision_type" value="recommend_payment" size="sm" pendingLabel="Saving…">Recommend payment</SubmitButton>
            <SubmitButton name="decision_type" value="recommend_partial_payment" variant="ghost" size="sm" pendingLabel="Saving…">Partial payment</SubmitButton>
            <SubmitButton name="decision_type" value="request_more_evidence" variant="ghost" size="sm" pendingLabel="Saving…">Need evidence</SubmitButton>
            <SubmitButton name="decision_type" value="confirm_payment_received" variant="ghost" size="sm" pendingLabel="Saving…">Confirm received</SubmitButton>
            <SubmitButton name="decision_type" value="no_platform_determination" variant="danger" size="sm" pendingLabel="Saving…">No determination</SubmitButton>
          </form>
        </AdminReviewCard>
      ))}
      {(disputedApps || []).map((application: any) => (
        <AdminReviewCard key={application.id} icon="⚖️" iconColor="yellow" title={application.jobs?.title || 'Disputed application'} subtitle={application.profiles?.display_name || 'Applicant'} meta={application.updated_at ? `updated ${new Date(application.updated_at).toLocaleString()}` : undefined} status={application.status}>
          <p className="muted" style={{ marginTop: 10 }}>Application disputes stay on the marketplace workflow. Payment disputes use the staff review form above when a payment-dispute record exists.</p>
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
          <p className="muted" style={{ marginTop: 10 }}>Conversation {String(message.conversation_id || '').slice(0, 8)}…</p>
          <form action={moderateMessage} className="row-actions" style={{ marginTop: 12 }}>
            <input type="hidden" name="message_id" value={message.id} />
            <label className="small" htmlFor={`moderation-reason-${message.id}`}>Moderation reason (required, 10–500 characters)</label>
            <textarea id={`moderation-reason-${message.id}`} name="reason" required minLength={10} maxLength={500} rows={2} style={{ width: '100%', marginBottom: 8 }} />
            <SubmitButton name="status" value="approved" size="sm" pendingLabel="Saving…">Approve and deliver</SubmitButton>
            <SubmitButton name="status" value="blocked" variant="ghost" size="sm" pendingLabel="Saving…">Keep blocked</SubmitButton>
            <SubmitButton name="status" value="removed" variant="danger" size="sm" pendingLabel="Saving…">Remove</SubmitButton>
          </form>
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
                  ) : user.account_status && user.account_status !== 'active' ? (
                    <form action={restoreAccountStatus} className="row-actions">
                      <input type="hidden" name="user_id" value={user.id} />
                      <input name="reason" required minLength={10} maxLength={500} placeholder="Restoration reason (10+ characters)" />
                      <SubmitButton size="sm" pendingLabel="Restoring…">Restore active</SubmitButton>
                    </form>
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

  const jobsContent = (
    <div className="grid two">
      {reviewJobsError && <div className="warning-box" role="alert">Job review queue could not be loaded. Refresh and try again.</div>}
      {!reviewJobsError && !reviewJobs?.length && <p style={{ fontSize: 13 }}>No jobs are waiting for staff review.</p>}
      {(reviewJobs || []).map((job: any) => (
        <AdminReviewCard key={job.id} icon="💼" iconColor="blue" title={job.title || 'Job'} subtitle={[job.city, job.region].filter(Boolean).join(', ')} meta={job.created_at ? new Date(job.created_at).toLocaleString() : undefined} status={job.status}>
          <form action={reviewJob} className="row-actions" style={{ marginTop: 12 }}>
            <input type="hidden" name="job_id" value={job.id} />
            <textarea name="reason" required minLength={3} maxLength={500} rows={2} placeholder="Review reason" style={{ width: '100%', marginBottom: 8 }} />
            <SubmitButton name="decision" value="approve" size="sm" pendingLabel="Saving…">Approve job</SubmitButton>
            <SubmitButton name="decision" value="reject" variant="danger" size="sm" pendingLabel="Saving…">Reject job</SubmitButton>
          </form>
        </AdminReviewCard>
      ))}
    </div>
  )

  const incidentsContent = (
    <div className="grid two">
      {incidentsError && <div className="warning-box" role="status">Incident records could not be loaded. Staff incident updates stay fail-closed until the backend queue is readable.</div>}
      {!incidentsError && !incidents?.length && <p style={{ fontSize: 13 }}>No incident cases are visible to this staff account.</p>}
      {(incidents || []).map((incident: any) => (
        <AdminReviewCard key={incident.id} icon="🚨" iconColor="yellow" title={incident.summary || 'Incident case'} subtitle={incident.id} meta={incident.created_at ? new Date(incident.created_at).toLocaleString() : undefined} status={incident.status} />
      ))}
      <div className="card">
        <h3 style={{ marginBottom: 8 }}>Audit trail</h3>
        {auditLogsError && <p className="muted">Audit logs could not be loaded from the current backend.</p>}
        {!auditLogsError && !auditLogs?.length && <p className="muted">No staff audit records are visible.</p>}
        {(auditLogs || []).map((entry: any) => (
          <p key={entry.id} style={{ fontSize: 12, fontFamily: 'monospace' }}>{entry.created_at ? new Date(entry.created_at).toLocaleString() : ''} · {entry.action || 'action'} · {String(entry.target_id || '').slice(0, 8)}</p>
        ))}
      </div>
    </div>
  )

  return (
    <div className={`${styles.dashboard} mort-admin-dashboard`}>
      <PageHeaderWithActions title="Staff dashboard" eyebrow="Administration" description="Review users, verification, reports, disputes, flagged messages, support, and proof. Actions fail closed when a backend RPC rejects the request." />
      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />
      {safetyPingsError && <div className="warning-box" role="alert" style={{ marginBottom: 16 }}>Safety pings could not be loaded; the dashboard may be incomplete.</div>}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 8 }}>Payment operations visibility</h3>
        <p style={{ fontSize: 13 }}>
          Stripe runtime status: {stripeRuntime?.status || stripeRuntime?.runtime_status || (stripeRuntime ? 'loaded' : 'unavailable')}.
          Live charges, transfers, and payouts stay disabled on this website. Staff payment review uses the Disputes tab when payment-dispute records are readable.
        </p>
      </div>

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
        <MetricCard icon="🎧" label="Open tickets" value={supportQueueError ? '—' : <CountUp value={supportTickets.length} />} />
        <MetricCard icon="💼" label="Jobs" value={jobsError ? '—' : <CountUp value={jobsCount || 0} />} />
      </div>

      <LocalTabs
        tabs={[
          { key: 'verifications', label: 'Verifications', icon: '✅', badge: pendingVerifications, content: verificationsContent },
          { key: 'reports', label: 'Reports', icon: '⚠️', badge: openReports, content: reportsContent },
          { key: 'disputes', label: 'Disputes', icon: '⚖️', badge: (paymentDisputes?.length || 0) + (disputedApps?.length || 0), content: disputesContent },
          { key: 'moderation', label: 'Moderation', icon: '🛡️', badge: flaggedMessages?.length || 0, content: moderationContent },
          { key: 'proof', label: 'Proof review', icon: '📸', content: proofContent },
          { key: 'tickets', label: 'Support', icon: '🎧', content: ticketsContent },
          { key: 'jobs', label: 'Jobs', icon: '💼', badge: reviewJobs?.length || 0, content: jobsContent },
          { key: 'incidents', label: 'Incidents', icon: '🚨', badge: incidents?.length || 0, content: incidentsContent },
          { key: 'users', label: 'Users', icon: '👤', badge: pendingRoleRequests.length, content: usersContent },
        ]}
      />
    </div>
  )
}
