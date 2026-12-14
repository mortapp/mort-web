'use client'

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">⚠️</div>
      <h3>Something went wrong</h3>
      <p>We could not load this page. Please try again. If the problem continues, contact MORT Support.</p>
      <button className="btn primary" style={{ marginTop: 12 }} onClick={() => reset()}>
        Try again
      </button>
    </div>
  )
}
