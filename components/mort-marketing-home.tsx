'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'
import ui from './mort-index-home.module.css'

type ApplyState = 'idle' | 'applying' | 'applied' | 'view'
type Role = 'teen' | 'adult'

const stages = [
  {
    eyebrow: 'What you see',
    address: 'Broad Ripple area · 1.2 mi',
    explanation: 'Area and distance only. No street number, map pin, or coordinates.',
    status: 'Exact address: not shown',
  },
  {
    eyebrow: 'What you see',
    address: 'Broad Ripple area · 1.2 mi',
    explanation: 'You’re on the schedule. The exact address stays protected unless it’s needed.',
    status: 'Exact address: protected',
  },
  {
    eyebrow: 'While you travel and work',
    address: '1234 Example St',
    explanation: 'MORT navigation opens the route. The address appears only while it’s needed.',
    status: 'Exact address: visible for now',
  },
  {
    eyebrow: 'In your history',
    address: 'Broad Ripple area · 1.2 mi away',
    explanation: 'The exact address is gone from history. That protects the teen and the person who posted.',
    status: 'Exact address: removed',
  },
]

const categories = [
  ['Tutoring', 'Help with schoolwork'],
  ['Lawn care', 'Mowing and yard work'],
  ['Dog walking', 'Pet care nearby'],
  ['Errands', 'Everyday helpful tasks'],
  ['Car washing', 'Neighborhood car care'],
  ['Moving help', 'Age-appropriate assistance'],
]

const sampleDescription = 'Mow my front lawn, it’s about half an acre'
const payAmounts = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

export function MortMarketingHome({ isSignedIn = false }: { isSignedIn?: boolean }) {
  const [applyState, setApplyState] = useState<ApplyState>('idle')
  const [role, setRole] = useState<Role>('teen')
  const [stageIndex, setStageIndex] = useState(0)
  const [helpMessage, setHelpMessage] = useState('Demo only. This preview does not send alerts or contact anyone.')
  const [isHolding, setIsHolding] = useState(false)
  const [postText, setPostText] = useState('')
  const [suggestionsVisible, setSuggestionsVisible] = useState(false)
  const [selectedPay, setSelectedPay] = useState(30)
  const [customPay, setCustomPay] = useState<number | ''>('')
  const [showCustomPay, setShowCustomPay] = useState(false)
  const applyTimers = useRef<number[]>([])
  const holdTimer = useRef<number | null>(null)
  const holdActivated = useRef(false)
  const postTimer = useRef<number | null>(null)
  const postRevealTimer = useRef<number | null>(null)
  const postRef = useRef<HTMLElement>(null)
  const nextPath = role === 'teen' ? '/app/teen/jobs' : '/app'
  const signupHref = `/signup?role=${role}&next=${encodeURIComponent(nextPath)}`
  const actionHref = isSignedIn ? '/app' : signupHref
  const currentStage = stages[stageIndex]
  const roleContent = role === 'teen'
    ? {
        heroHeadline: 'Earn nearby.',
        heroDescription: 'Eligible teens 13–17 can browse nearby jobs, apply, and track the work. Availability depends on location, verification, and account status.',
        navCta: 'Start as a teen',
        title: 'Turn your time into something.',
        description: 'Find age-appropriate local work, apply, and keep a record of completed jobs. MORT is a marketplace, not an employer.',
        button: 'Create a teen account',
        tabs: ['Home', 'Explore', 'Inbox', 'Profile'],
      }
    : {
        heroHeadline: 'Hire nearby.',
        heroDescription: 'Post a local job in plain words, review applicants, and manage the work from one place.',
        navCta: 'Start hiring',
        title: 'Post it. Pick the right teen.',
        description: 'Describe the job, review applicants, and manage the work from one place. Built for neighbors and local businesses.',
        button: 'Create an adult account',
        tabs: ['Home', 'Explore', '+', 'Inbox', 'Profile'],
      }

  const runApply = () => {
    applyTimers.current.forEach((timer) => window.clearTimeout(timer))
    setApplyState('idle')
    applyTimers.current = [
      window.setTimeout(() => setApplyState('applying'), 500),
      window.setTimeout(() => setApplyState('applied'), 1700),
      window.setTimeout(() => setApplyState('view'), 3000),
    ]
  }

  const beginHelpHold = (event: { preventDefault: () => void }) => {
    event.preventDefault()
    if (holdTimer.current !== null) return
    holdActivated.current = false
    setIsHolding(true)
    setHelpMessage('Keep holding…')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    holdTimer.current = window.setTimeout(() => {
      holdActivated.current = true
      setIsHolding(false)
      setHelpMessage('Demo complete. No alert was sent. In immediate danger, call 911.')
      holdTimer.current = null
    }, reducedMotion ? 300 : 1250)
  }

  const endHelpHold = () => {
    if (holdTimer.current === null) return
    window.clearTimeout(holdTimer.current)
    holdTimer.current = null
    setIsHolding(false)
    if (!holdActivated.current) setHelpMessage('Demo released. Nothing was sent.')
  }

  const replayPost = () => {
    if (postTimer.current !== null) window.clearInterval(postTimer.current)
    if (postRevealTimer.current !== null) window.clearTimeout(postRevealTimer.current)
    setSelectedPay(30)
    setCustomPay('')
    setShowCustomPay(false)
    setSuggestionsVisible(false)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPostText(sampleDescription)
      setSuggestionsVisible(true)
      return
    }
    setPostText('')
    let index = 0
    const timer = window.setInterval(() => {
      index += 1
      setPostText(sampleDescription.slice(0, index))
      if (index >= sampleDescription.length) {
        window.clearInterval(timer)
        postTimer.current = null
        postRevealTimer.current = window.setTimeout(() => setSuggestionsVisible(true), 300)
      }
    }, 32)
    postTimer.current = timer
  }

  useEffect(() => {
    const node = postRef.current
    if (!node) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        replayPost()
        observer.disconnect()
      }
    }, { threshold: 0.35 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => () => {
    applyTimers.current.forEach((timer) => window.clearTimeout(timer))
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    if (postTimer.current !== null) window.clearInterval(postTimer.current)
    if (postRevealTimer.current !== null) window.clearTimeout(postRevealTimer.current)
  }, [])

  const closeMobileNav = (event: { currentTarget: HTMLElement }) => {
    event.currentTarget.closest('details')?.removeAttribute('open')
  }

  const applyLabel = {
    idle: 'Apply',
    applying: 'Applying',
    applied: 'Applied ✓',
    view: 'View application',
  }[applyState]

  return (
    <div className={ui.page}>
      <header>
        <div className="wrap">
          <Link className="logo" href="#top" aria-label="MORT home">MORT<span>.</span></Link>
          <nav aria-label="Primary">
            <a href="#how">How it works</a><a href="#work">Work</a><a href="#safety">Safety</a><a href="#privacy">Privacy</a><a href="#guardians">Guardians</a><Link href="/legal/terms">Legal</Link>
          </nav>
          <details className={ui.mobileNav}>
            <summary>Menu</summary>
            <div>
              <a href="#how" onClick={closeMobileNav}>How it works</a>
              <a href="#work" onClick={closeMobileNav}>Work</a>
              <a href="#safety" onClick={closeMobileNav}>Safety</a>
              <a href="#privacy" onClick={closeMobileNav}>Privacy</a>
              <a href="#guardians" onClick={closeMobileNav}>Guardians</a>
              <Link href="/legal/terms" onClick={closeMobileNav}>Legal</Link>
              <Link href={isSignedIn ? '/app' : '/login'} onClick={closeMobileNav}>{isSignedIn ? 'Dashboard' : 'Sign in'}</Link>
            </div>
          </details>
          <ThemeToggle />
          <Link className="signin" href={isSignedIn ? '/app' : '/login'}>{isSignedIn ? 'Dashboard' : 'Sign in'}</Link>
          <Link className="btn sm" href={actionHref}>{isSignedIn ? 'Open MORT' : roleContent.navCta}</Link>
        </div>
      </header>

      <main id="main">
        <div className="wrap hero" id="top">
          <div className={ui.heroPanel}>
            <h1>{roleContent.heroHeadline}<br />Move smart.</h1>
            <p className="lede" aria-live="polite">{roleContent.heroDescription}</p>
            <div className={ui.heroChooser}>
              <p className={ui.heroChooserPrompt}>I’m here to…</p>
              <div className={ui.heroChooserOptions} role="group" aria-label="Choose the side of MORT you’re here for">
                <button className={ui.heroChooserOption} type="button" aria-pressed={role === 'teen'} onClick={() => setRole('teen')}>
                  <strong>I’m a teen</strong><span>Find nearby work</span>
                </button>
                <button className={ui.heroChooserOption} type="button" aria-pressed={role === 'adult'} onClick={() => setRole('adult')}>
                  <strong>I’m hiring</strong><span>Post a local job</span>
                </button>
              </div>
            </div>
            <div className="row"><Link className="btn" href={actionHref}>{isSignedIn ? 'Open MORT' : roleContent.button}</Link><a className="btn ghost" href="#how">See how it works</a></div>
            <p className="hint">MORT provides marketplace tools. It does not guarantee safety, payment, or job quality. Availability varies by location and account.</p>
          </div>
          <div
            className="stage"
            role="group"
            aria-label={role === 'teen' ? 'Illustrative teen job-search app preview' : 'Illustrative adult job-posting app preview'}
          >
            <p className={ui.previewCaption}>Illustrative preview · sample data</p>
            <div className={`phone${role === 'adult' ? ` ${ui.phoneAdult}` : ''}`} data-audience={role} key={role}>
              {role === 'teen' ? (
                <>
                  <h4>Quick jobs</h4>
                  <div className="rail"><div className="chip"><b>Take out bins</b><span>10 min · $10</span></div><div className="chip"><b>Water plants</b><span>15 min · $12</span></div><div className="chip"><b>Carry groceries</b><span>20 min · $15</span></div></div>
                  <div className="job"><div className="top"><span className="dist">0.4 mi</span><span>Sample poster · example only</span></div><div className="t">Walk Biscuit around the block</div><div className="m">Today, 4:30 PM · 30 min</div><div className="foot"><span className="pay">$20</span><button className="apply" type="button" data-s={applyState} aria-live="polite" aria-label="Apply to illustrative sample job" onClick={() => { if (applyState === 'idle') runApply() }}>{applyLabel}{applyState === 'applying' && <span className="dots" aria-hidden="true" />}</button></div></div>
                  <div className="job"><div className="top"><span className="dist">0.9 mi</span><span>Sample poster · example only</span></div><div className="t">Rake front yard leaves</div><div className="m">Sat, 10:00 AM · 1 hr</div><div className="foot"><span className="pay">$30</span><button className="apply" type="button" tabIndex={-1} aria-hidden="true">Apply</button></div></div>
                </>
              ) : (
                <>
                  <div className={ui.phoneDraftTop}><span>JOB POST</span><span>EXAMPLE DRAFT</span></div>
                  <h4 className={ui.phoneTitle}>Tell MORT what you need</h4>
                  <div className={ui.phonePrompt}>
                    <span className={ui.phonePromptLabel}>YOUR DESCRIPTION</span>
                    <p>“{sampleDescription}”</p>
                  </div>
                  <div className={ui.phoneDraftHeader}><strong>Suggested details</strong><span>Review each one</span></div>
                  <div className={ui.phoneDraftRows}>
                    <div className={ui.phoneDraftRow}><span>Title</span><b>Mow the front lawn</b></div>
                    <div className={ui.phoneDraftRow}><span>Category</span><b>Lawn care</b></div>
                    <div className={ui.phoneDraftRow}><span>Time</span><b>About 1 hr</b></div>
                    <div className={ui.phoneDraftRow}><span>Tools</span><b>Poster provides mower</b></div>
                  </div>
                  <div className={ui.phoneDraftPay}><span>Suggested pay</span><strong>$30</strong></div>
                  <p className={ui.phoneDraftNote}>Review and edit every detail before it goes live.</p>
                </>
              )}
              <div className="tabs">
                {roleContent.tabs.map((tab, index) => tab === '+' ? (
                  <b className="plus on" aria-label="Post a job" key={`${tab}-${index}`}>+</b>
                ) : (
                  <span className={role === 'teen' && index === 0 ? 'on' : ''} key={tab}>{tab}</span>
                ))}
              </div>
            </div>
            {role === 'teen' && <button className="replay" type="button" onClick={runApply}>Replay sample interaction</button>}
          </div>
        </div>

        <section id="how"><div className="wrap split">
          <h2>From first look to first job.</h2>
          <div className="steps">
            <div><h3>See the work</h3><p>Jobs show up the moment you open MORT, with distance, who’s posting, pay, and time up front.</p></div>
            <div><h3>Apply in one tap</h3><p>Send a short, honest application. The person posting reviews and chooses.</p></div>
            <div><h3>Do it and build a reputation</h3><p>Agree on the details, follow the job steps, and earn the reliability that opens up better work.</p></div>
          </div>
        </div></section>

        <section id="work" className="work"><div className="wrap">
          <h2>Start with what you can do.</h2>
          <div className="cats">{categories.map(([title, description]) => <div className="cat" key={title}><h3>{title}</h3><p>{description}</p></div>)}</div>
        </div></section>

        <section className="band" id="safety"><div className="wrap safe">
          <div>
            <h2>Safety tools support the work. They do not replace supervision.</h2>
            <div className="pts">
              <div><h3>Adults verify before marketplace access</h3><p>Adult accounts must be approved before they can post tasks or contact teens through marketplace workflows.</p></div>
              <div><h3>Verification evidence stays private</h3><p>Identity and school-ID submissions are available to the account holder and authorized MORT reviewers, not shown on public profiles.</p></div>
              <div><h3>Guardian access stays scoped</h3><p>Guardian oversight uses an active, teen-consented connection and is limited to the linked teen. Some tasks require Guardian approval.</p></div>
              <div><h3>Conversations stay tied to a task</h3><p>Messaging opens for accepted applications and uses server-side safeguards. Users can block accounts and report concerns.</p></div>
              <div><h3>Check-ins and location privacy matter</h3><p>Active work can include scheduled safety check-ins. Public listings show an area and distance rather than a precise address.</p></div>
            </div>
            <p className="small">MORT is not emergency dispatch and does not guarantee safety. In immediate danger, call 911. Task eligibility depends on age, location, task details, and account status.</p>
          </div>
          <div className="hold">
            <p className={ui.holdCaption} id="help-demo-note" role="note">Demo only · No alert is sent</p>
            <button className={`hb${isHolding ? ' go' : ''}`} type="button" id="hb" aria-describedby="help-demo-note hm" onPointerDown={beginHelpHold} onPointerUp={endHelpHold} onPointerLeave={endHelpHold} onPointerCancel={endHelpHold} onKeyDown={(event) => { if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) beginHelpHold(event) }} onKeyUp={(event) => { if (event.key === ' ' || event.key === 'Enter') endHelpHold() }}>
              Try demo hold
            </button>
            <p className="hmsg" id="hm" aria-live="polite">{helpMessage}</p>
          </div>
        </div></section>

        <section className="priv" id="privacy"><div className="wrap">
          <h2>Your address isn’t a permanent record.</h2>
          <div className="prow">
            <div className="stages" role="tablist" aria-label="Job stage">
              {['Before anyone is accepted', 'Accepted, before travel', 'On the way and on the job', 'After it’s done'].map((label, index) => <button type="button" role="tab" aria-selected={stageIndex === index} onClick={() => setStageIndex(index)} key={label}>{label}</button>)}
            </div>
            <div className="panel" role="tabpanel" aria-live="polite">
              <div className="k">{currentStage.eyebrow}</div>
              <div className="addr">{stageIndex === 2 ? <span className="mask">{currentStage.address}</span> : currentStage.address}</div>
              <p className="why">{currentStage.explanation}</p>
              <span className="tag">{currentStage.status}</span>
              <p className="sample">Sample address for illustration.</p>
            </div>
          </div>
        </div></section>

        <section className="post" id="post" ref={postRef}><div className="wrap">
          <h2>Posting is a sentence, not a form.</h2>
          <div className="pgrid">
            <div>
              <p className="lede">Describe the job in plain words, then review the title, category, time, tools, and pay before publishing. Adults must complete verification before posting.</p>
              <p className="pnote">Listings are designed to show area and distance first. Exact location details are limited until they are needed for the job.</p>
              <div className="row replay-row"><button className="btn ghost" type="button" onClick={replayPost}>Replay</button></div>
            </div>
            <div className="sheet" aria-label="Illustration of the MORT post-a-job flow">
              <h4>What do you need help with?</h4>
              <div className="field" aria-live="polite">{postText}<span className="caret" aria-hidden="true" /></div>
              <div className={`sug${suggestionsVisible ? ' on' : ''}`}>
                <div><span>Title</span><b>Mow the front lawn</b></div>
                <div><span>Category</span><b>Lawn care</b></div>
                <div><span>Time needed</span><b>About 1 hr</b></div>
                <div><span>Tools</span><b>Poster provides mower</b></div>
              </div>
              <div className="pay"><div className="lab">Pay · tap to change, or type an amount</div>
                <div className="pills" role="group" aria-label="Pay amount">
                  {payAmounts.map((amount) => <button type="button" aria-pressed={!showCustomPay && selectedPay === amount} onClick={() => { setSelectedPay(amount); setShowCustomPay(false) }} key={amount}>${amount}{amount === 30 && <span className="rec">Suggested</span>}</button>)}
                  {showCustomPay ? <input type="number" min="10" inputMode="numeric" placeholder="$ amount" aria-label="Type a pay amount, minimum 10 dollars" value={customPay} onChange={(event) => { const value = event.target.value; setCustomPay(value === '' ? '' : Math.max(10, Math.floor(Number(value)))) }} /> : <button type="button" onClick={() => setShowCustomPay(true)}>Other</button>}
                </div>
              </div>
              <p className="rule">Late-cancellation window: set by MORT from the job’s length and effort, shown before you publish.</p>
            </div>
          </div>
        </div></section>

        <section><div className="wrap">
          <h2>One product, two sides of the street.</h2>
          <div className="roles">
            <div className="seg" role="tablist" aria-label="Choose your role">
              <button type="button" role="tab" aria-selected={role === 'teen'} onClick={() => setRole('teen')}>I’m a teen</button>
              <button type="button" role="tab" aria-selected={role === 'adult'} onClick={() => setRole('adult')}>I’m hiring</button>
            </div>
            <div className="rolebody" role="tabpanel">
              <div><h3>{roleContent.title}</h3><p>{roleContent.description}</p><Link className="btn" href={actionHref}>{isSignedIn ? 'Open MORT' : roleContent.button}</Link></div>
              <div className="bar" aria-label="App navigation">{roleContent.tabs.map((tab, index) => tab === '+' ? <b className="plus" aria-label="Post a job" key={`${tab}-${index}`}>+</b> : <span className={index === 0 ? 'on' : ''} key={tab}>{tab}</span>)}</div>
            </div>
          </div>
        </div></section>

        <section id="guardians"><div className="wrap split">
          <h2>Guardians can stay connected.</h2>
          <div className="steps">
            <div><h3>Link with consent</h3><p>A guardian connection requires an invite and acceptance. Oversight is limited to linked teens.</p></div>
            <div><h3>Review relevant activity</h3><p>Guardians can see connected teens, applications, and safety pings that the account is authorized to view.</p></div>
            <div><h3>Pause when needed</h3><p>A connected guardian can pause a teen account so new applications and messages stop until the account is resumed.</p></div>
            <div className="row" style={{ paddingTop: 24 }}><Link className="btn" href={isSignedIn ? '/app' : '/signup?role=guardian&next=/app/guardian'}>{isSignedIn ? 'Open MORT' : 'Create a guardian account'}</Link></div>
          </div>
        </div></section>

        <section className="band cta"><div className="wrap"><h2>A local marketplace for nearby work.</h2><p className="lede" style={{ marginTop: 16 }}>MORT does not employ teens, run payroll, or guarantee payment. People arrange work and payment according to the listing and applicable rules.</p><div className="row" style={{ marginTop: 32 }}><Link className="btn" style={{ background: '#fff', color: '#000', borderColor: '#fff' }} href={actionHref}>{isSignedIn ? 'Open MORT' : 'Get started'}</Link><Link className="btn ghost" href={isSignedIn ? '/app' : '/login'}>{isSignedIn ? 'Dashboard' : 'Sign in'}</Link></div></div></section>
      </main>

      <footer><div className="wrap">
        <div><b>MORT</b><br />Local marketplace for eligible teens, adults, and guardians.<br />© 2026 MORT. Availability and features vary by location and account status.</div>
        <nav aria-label="Footer"><Link href="/safety">Safety</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/privacy">Privacy</Link><Link href="/account-deletion">Delete account</Link><Link href={isSignedIn ? '/app' : '/login'}>{isSignedIn ? 'Dashboard' : 'Sign in'}</Link></nav>
      </div></footer>
    </div>
  )
}
