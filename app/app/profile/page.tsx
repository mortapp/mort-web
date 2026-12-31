import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageHeaderWithActions, Status, XPBar, BadgeRow } from '@/components/ui'
import { Toast } from '@/components/toast'
import { AppearanceCard } from '@/components/appearance-card'
import { calculateAgeFromDateOfBirth } from '@/lib/age'
import { saveAdultAdPreference } from '@/app/app/actions'
import { SubmitButton } from '@/components/submit-button'
import { webAdDecision } from '@/lib/ad-policy.mjs'
export const dynamic = 'force-dynamic'

function getLevelInfo(xp: number) {
  if (xp < 100) return { level: 1, name: 'New Hustler', next: 100 }
  if (xp < 300) return { level: 2, name: 'Trusted Helper', next: 300 }
  if (xp < 600) return { level: 3, name: 'Local Pro', next: 600 }
  if (xp < 1000) return { level: 4, name: 'Verified Hustler', next: 1000 }
  return { level: 5, name: 'MORT Elite', next: 1000 }
}

export default async function Profile({ searchParams }: { searchParams?: Promise<Record<string,string>> }) {
  const { supabase, profile, user } = await requireUser()
  const sp = await searchParams
  const xp = profile?.xp_points || 0
  const age = calculateAgeFromDateOfBirth(profile?.date_of_birth || '')
  const { data: adPreferences } = profile?.role === 'adult'
    ? await supabase.from('user_ad_preferences').select('personalized_ads_allowed').eq('user_id', user.id).maybeSingle()
    : { data: null }
  const personalizedOptOut = adPreferences ? adPreferences.personalized_ads_allowed === false : false
  const rewardedDecision = webAdDecision({
    role: profile?.role,
    age,
    format: 'rewarded',
    placement: 'profile',
    personalizedOptOut,
  })
  const homeBannerDecision = webAdDecision({
    role: profile?.role,
    age,
    format: 'banner',
    placement: profile?.role === 'teen' ? 'teen_dashboard_home' : profile?.role === 'adult' ? 'adult_dashboard_home' : 'dashboard_home',
    personalizedOptOut,
  })
  const lvl = getLevelInfo(xp)
  const calculatedAge = calculateAgeFromDateOfBirth(profile?.date_of_birth || '')

  const badges = [
    { icon: '🐕', label: 'Dog Walker', earned: false },
    { icon: '🌿', label: 'Lawn Helper', earned: false },
    { icon: '⚡', label: 'Fast Responder', earned: false },
    { icon: '⭐', label: '5-Star Worker', earned: false },
    { icon: '🛡️', label: 'Guardian Verified', earned: !!profile?.guardian_required },
    { icon: '✅', label: 'Safe Check-In', earned: false },
    { icon: '🌅', label: 'Weekend Warrior', earned: false },
    { icon: '🔥', label: 'First Hustle', earned: false },
  ]

  return (
    <>
      <PageHeaderWithActions
        title="Account settings"
        eyebrow="Your account"
        description={user.email || ''}
      >
        <Status value={profile?.verification_status} />
      </PageHeaderWithActions>

      <Toast message={sp?.error || sp?.message} variant={sp?.error ? 'error' : 'default'} />

      <div className="grid two" style={{gap:24,alignItems:'start'}}>
        {/* Edit form */}
        <div className="card form">
          <h3 style={{marginBottom:20}}>Profile details</h3>
          <div className="warning-box" role="status" style={{ marginBottom: 16 }}>Profile editing is temporarily unavailable. Your current details are shown read-only.</div>
          <div className="grid two">
            <label>
              Display name
              <input name="display_name" defaultValue={profile?.display_name || ''} placeholder="Your name" readOnly />
            </label>
            <label>
              Username
              <input name="username" defaultValue={profile?.username || ''} placeholder="@username" readOnly />
            </label>
            <label>
              City
              <input name="city" defaultValue={profile?.city || ''} placeholder="Indianapolis" readOnly />
            </label>
            <label>
              State
              <input name="state" defaultValue={profile?.region || ''} placeholder="IN" readOnly />
            </label>
            <label>
              Age
              <input value={calculatedAge === null ? 'Not available' : `${calculatedAge} years`} readOnly aria-label="Calculated age" />
              <span className="field-hint">Calculated from your private date of birth.</span>
            </label>
            <label>
              Role
              <input value={profile?.role || 'not chosen'} disabled style={{opacity:0.5,cursor:'not-allowed'}} />
            </label>
          </div>
          <button type="button" className="btn" disabled>Profile editing unavailable</button>
          <div className="row-actions" style={{ marginTop: 16 }}>
            <Link href="/reset-password" className="btn ghost sm">Reset password</Link>
            <Link href="/app/verify" className="btn ghost sm">Verification</Link>
            <Link href="/app/notifications" className="btn ghost sm">Notifications</Link>
            <Link href="/account-deletion" className="btn ghost sm">Delete account</Link>
          </div>
        </div>

        {/* Stats & badges */}
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          <AppearanceCard />
          <div className="card">
            <h3 style={{marginBottom:12}}>Advertising</h3>
            <p style={{fontSize:13,marginBottom:12}}>
              Dashboard home pages do not show banner ads. {homeBannerDecision.reason} {rewardedDecision.reason}
            </p>
            {profile?.role === 'adult' ? (
              <form action={saveAdultAdPreference} className="form">
                <label style={{display:'flex',gap:8,alignItems:'center'}}>
                  <input type="checkbox" name="personalized_ads_allowed" defaultChecked={!personalizedOptOut} />
                  Allow personalized ads
                </label>
                <p className="muted" style={{fontSize:12}}>Adult personalized ads are enabled unless you opt out. Uncheck the box to opt out.</p>
                <SubmitButton size="sm" pendingLabel="Saving…">Save advertising preference</SubmitButton>
              </form>
            ) : (
              <p style={{fontSize:13}}>This account does not receive rewarded-ad requests. Guardians cannot change teen reward-ad settings.</p>
            )}
          </div>
          <div className="card">
            <h3 style={{marginBottom:16}}>Hustle progress</h3>
            <XPBar current={xp} max={lvl.next} level={lvl.level} levelName={lvl.name} />
          </div>

          <div className="card">
            <h3 style={{marginBottom:12}}>Badges</h3>
            <BadgeRow badges={badges} />
            <p style={{fontSize:12,color:'var(--muted)',marginTop:12}}>Complete jobs and challenges to earn badges.</p>
          </div>

          <div className="card">
            <h3 style={{marginBottom:12}}>Account info</h3>
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13}}>
                <span style={{color:'var(--muted)'}}>Email</span>
                <span>{user.email}</span>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13}}>
                <span style={{color:'var(--muted)'}}>Role</span>
                <span style={{textTransform:'capitalize'}}>{profile?.role || 'not set'}</span>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13}}>
                <span style={{color:'var(--muted)'}}>Verification</span>
                <Status value={profile?.verification_status} />
              </div>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13}}>
                <span style={{color:'var(--muted)'}}>XP Points</span>
                <span style={{color:'var(--yellow)',fontWeight:700}}>{xp}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
