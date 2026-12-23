import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" className="section container" style={{ textAlign: 'center', padding: '80px 24px' }}>
      <p className="muted" style={{ letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: 12 }}>404</p>
      <h1 style={{ marginTop: 12 }}>This page is not available.</h1>
      <p style={{ marginTop: 12, color: 'var(--muted)' }}>The link may be outdated, or the page may require a different account.</p>
      <div className="row-actions" style={{ justifyContent: 'center', marginTop: 24 }}>
        <Link href="/" className="btn primary">Back to MORT</Link>
        <Link href="/login" className="btn ghost">Sign in</Link>
      </div>
    </main>
  )
}
