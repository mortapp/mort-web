import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" className="section container" style={{ textAlign: 'center', padding: '80px 24px' }}>
      <div className="empty-state" style={{ maxWidth: 480, margin: '0 auto' }}>
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p>This page may have moved, is no longer available, or requires a different account.</p>
        <div className="row-actions" style={{ justifyContent: 'center', marginTop: 16 }}>
          <Link href="/" className="btn primary">Go home</Link>
          <Link href="/login" className="btn ghost">Sign in</Link>
          <Link href="/safety" className="btn ghost">Safety</Link>
        </div>
      </div>
    </main>
  )
}
