import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="section container" style={{ textAlign: 'center' }}>
      <div className="empty-state" style={{ maxWidth: 480, margin: '0 auto' }}>
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p>This page may have moved or is no longer available.</p>
        <div className="row-actions" style={{ marginTop: 16 }}>
          <Link href="/" className="btn primary">Go home</Link>
          <Link href="/safety" className="btn ghost">Safety</Link>
        </div>
      </div>
    </main>
  )
}
