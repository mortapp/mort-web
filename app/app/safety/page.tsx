import { randomUUID } from 'node:crypto'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status } from '@/components/ui'
import { safetyPing } from '../teen/actions'
import { SubmitButton } from '@/components/submit-button'
import Link from 'next/link'
import { Toast } from '@/components/toast'
export const dynamic = 'force-dynamic'

export default async function Safety({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const sp = await searchParams
  const { supabase, user, profile } = await requireUser()
  const isTeen = profile?.role === 'teen'
  const [{ data: pings, error: pingsError }, { data: checkinResult, error: checkinsError }] = isTeen
    ? await Promise.all([
      supabase.from('safety_pings').select('*').eq('teen_id', user.id).order('created_at', {ascending:false}).limit(20),
      supabase.rpc('get_my_active_job_checkins'),
    ])
    : [{ data: [], error: null }, { data: [], error: null }]
  const checkins = Array.isArray(checkinResult) ? checkinResult : []
  const scheduledCheckins = checkins.filter((checkin: any) => checkin.status === 'scheduled' && checkin.checkin_id)

  return (
    <>
      <PageHeaderWithActions
        title="Safety center"
        eyebrow="Check-ins + emergency"
        description={isTeen ? 'Your safety tools. Use these during every job.' : 'Report a safety issue, review guidance, and use emergency services first if anyone is in danger.'}
      />

      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />

      <div className="emergency-disclaimer" style={{ marginBottom: 24 }}>
        ⚠️ <strong>MORT is not a replacement for calling 911 or local emergency services.</strong> If you or someone else is in immediate danger, call emergency services first — then use MORT to alert your guardian and MORT admins.
      </div>

      {!isTeen && (
        <div className="grid two" style={{ marginBottom: 24 }}>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Safety tools for this account</h3>
            <p style={{ fontSize: 14 }}>Job check-ins and SOS pings are teen tools. Adults, guardians, and staff can still report issues, review Safety Center guidance, and contact emergency services.</p>
            <div className="row-actions" style={{ marginTop: 16 }}>
              <Link href="/app/reports/new" className="btn danger">Report a safety issue</Link>
              {profile?.role === 'guardian' && <Link href="/app/guardian" className="btn">Guardian Mode</Link>}
              {profile?.role === 'admin' && <Link href="/app/admin" className="btn">Staff queue</Link>}
            </div>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>What to do first</h3>
            <p style={{ fontSize: 14 }}>If anyone is in immediate danger, call 911 or local emergency services. Then file a MORT report so staff can review the account, job, or message.</p>
          </div>
        </div>
      )}

      {/* Big SOS + Safe buttons */}
      {isTeen && <div className="grid two" style={{marginBottom:24,gap:16}}>
        <div className="sos-card">
          <div style={{fontSize:48,marginBottom:12}}>🚨</div>
          <h2 style={{fontSize:24,marginBottom:8,color:'var(--red)'}}>Need Help?</h2>
          <p style={{marginBottom:24,fontSize:15}}>Tap below to send an emergency ping to your guardian and MORT admin. Use this if you feel unsafe.</p>
          <form action={safetyPing}>
            <input type="hidden" name="status" value="needs_help" />
            <input type="hidden" name="client_request_id" value={randomUUID()} />
            <input type="hidden" name="note" value="SOS — I need help immediately." />
            <input type="hidden" name="immediate_danger" value="true" />
            <SubmitButton full variant="sos" size="lg" pendingLabel="Sending SOS…">
              🚨 SOS — I NEED HELP
            </SubmitButton>
          </form>
        </div>

        <div className="safe-card">
          <div style={{fontSize:48,marginBottom:12}}>✅</div>
          <h2 style={{fontSize:24,marginBottom:8,color:'var(--green)'}}>I&apos;m Safe</h2>
          <p style={{marginBottom:16,fontSize:15}}>Complete a scheduled check-in for an assigned job. This records the scheduled check-in; it is not an emergency alert.</p>
          {checkinsError ? <p role="alert">Scheduled check-ins could not be loaded. Refresh and try again.</p> : scheduledCheckins.length ? (
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {scheduledCheckins.map((checkin: any) => (
                <form action={safetyPing} key={checkin.checkin_id}>
                  <input type="hidden" name="status" value="ok" />
                  <input type="hidden" name="client_request_id" value={randomUUID()} />
                  <input type="hidden" name="checkin_id" value={checkin.checkin_id} />
                  <SubmitButton full variant="safe" size="lg" pendingLabel="Checking in…">
                    ✅ I&apos;M SAFE — {checkin.job_title || 'Assigned job'}
                  </SubmitButton>
                </form>
              ))}
            </div>
          ) : <p style={{fontSize:14}}>No scheduled job check-in is available right now.</p>}
        </div>
      </div>}

      {isTeen && <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 24 }}>
        ℹ️ Help pings are saved through MORT&apos;s protected safety workflow. Push notifications and SMS are not implemented; contact emergency services directly for immediate danger.
      </p>}

      {/* Custom ping form */}
      <div className="grid two" style={{marginBottom:24}}>
        {isTeen && <div className="card">
            <h3 style={{marginBottom:16}}>📍 Send a custom help ping</h3>
            <form action={safetyPing} className="form">
              <input type="hidden" name="status" value="needs_help" />
              <input type="hidden" name="client_request_id" value={randomUUID()} />
              <label>
                Note (optional)
                <textarea name="note" maxLength={500} placeholder="Tell your guardian and MORT what you need help with." />
              </label>
              <label style={{display:'flex',alignItems:'center',gap:8}}>
                <input name="immediate_danger" type="checkbox" /> I am in immediate danger
              </label>
            <SubmitButton full pendingLabel="Sending…">Send ping</SubmitButton>
          </form>
        </div>}

        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          <div className="card">
            <h3 style={{marginBottom:12}}>🚩 What gets flagged</h3>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {[
                'Off-platform payment pressure',
                'Private address requests too early',
                'Grooming or inappropriate language',
                'Harassment or bullying',
                'Fake jobs or scam attempts',
                'Unsafe travel or location requests',
                'Threats of any kind',
              ].map(item => (
                <div key={item} style={{display:'flex',alignItems:'center',gap:8,fontSize:13,color:'var(--muted2)'}}>
                  <span style={{color:'var(--danger)',fontSize:12}}>●</span> {item}
                </div>
              ))}
            </div>
          </div>
          <Link href="/app/reports/new" className="btn danger" style={{width:'100%',justifyContent:'center',padding:'14px',display:'flex'}}>
            ⚠️ Report a safety issue
          </Link>
        </div>
      </div>

      {/* Ping history */}
      {isTeen && <div className="card">
        <h3 style={{marginBottom:16}}>Recent safety pings</h3>
        {pingsError ? (
          <p role="alert">Safety history could not be loaded. Refresh and try again.</p>
        ) : !pings?.length ? (
          <div style={{textAlign:'center',padding:'32px 0',color:'var(--muted)'}}>
            <div style={{fontSize:32,marginBottom:8}}>📡</div>
            <p>No pings sent yet. Use check-ins during every job.</p>
          </div>
        ) : (
          <div className="timeline">
            {pings.map((p: any) => {
              const dotCls = p.status === 'ok' ? 'ok' : p.status === 'needs_help' ? 'bad' : 'warn'
              return (
                <div key={p.id} className="timeline-item">
                  <div className={`timeline-dot ${dotCls}`} />
                  <div className="timeline-content">
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <Status value={p.status} />
                      {p.note && <span style={{fontSize:13,color:'var(--muted2)'}}>{p.note}</span>}
                    </div>
                    <div className="timeline-time">{new Date(p.created_at).toLocaleString()}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>}
    </>
  )
}
