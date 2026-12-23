'use client'
import { useEffect } from 'react'

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="empty-state">
      <div className="empty-icon">⚠️</div>
      <h3>Something went wrong</h3>
      <p>{error.message || 'An unexpected error occurred loading this page.'}</p>
      <div className="row-actions" style={{ marginTop: 12, justifyContent: 'center' }}>
        <button className="btn primary" onClick={() => reset()}>Try again</button>
        <a className="btn ghost" href="/app">Back to dashboard</a>
      </div>
    </div>
  )
}
