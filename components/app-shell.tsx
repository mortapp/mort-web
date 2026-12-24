'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { RoleBadge } from '@/components/ui'
import { Logomark } from '@/components/logomark'
import { Icon } from '@/components/icons'
import { ThemeToggle } from '@/components/theme-toggle'

type NavItem = { href: string; icon: string; label: string; badge?: number; roles?: string[] }

const navItems: NavItem[] = [
  { href: '/app', icon: 'dashboard', label: 'Dashboard' },
  { href: '/app/teen/jobs', icon: 'search', label: 'Browse jobs', roles: ['teen','admin'] },
  { href: '/app/teen/applications', icon: 'clipboard', label: 'Applications', roles: ['teen','admin'] },
  { href: '/app/teen/active', icon: 'bolt', label: 'Active jobs', roles: ['teen','admin'] },
  { href: '/app/teen/saved', icon: 'bookmark', label: 'Saved jobs', roles: ['teen','admin'] },
  { href: '/app/teen/earnings', icon: 'wallet', label: 'Earnings', roles: ['teen','admin'] },
  { href: '/app/teen/reviews', icon: 'star', label: 'My reviews', roles: ['teen'] },
  { href: '/app/challenges', icon: 'trophy', label: 'Challenges', roles: ['teen','admin'] },
  { href: '/app/team-hustles', icon: 'users', label: 'Team hustles', roles: ['teen','adult','admin'] },
  { href: '/app/adult', icon: 'briefcase', label: 'Adult home', roles: ['adult','admin'] },
  { href: '/app/adult/post-job', icon: 'plus', label: 'Post a job', roles: ['adult','admin'] },
  { href: '/app/adult/jobs', icon: 'folder', label: 'My jobs', roles: ['adult','admin'] },
  { href: '/app/adult/applications', icon: 'users', label: 'Applicants', roles: ['adult','admin'] },
  { href: '/app/adult/assignments', icon: 'bolt', label: 'Assignments', roles: ['adult','admin'] },
  { href: '/app/adult/reviews', icon: 'star', label: 'Reviews', roles: ['adult','admin'] },
  { href: '/app/guardian', icon: 'shield', label: 'Guardian', roles: ['guardian','admin'] },
  { href: '/app/guardian/payments', icon: 'card', label: 'Payment authorization', roles: ['guardian','admin'] },
  { href: '/app/notifications', icon: 'bell', label: 'Notifications' },
  { href: '/app/messages', icon: 'message', label: 'Messages' },
  { href: '/app/safety', icon: 'alert', label: 'Safety center' },
  { href: '/app/verify', icon: 'shield', label: 'Identity verification' },
  { href: '/app/payments', icon: 'card', label: 'Payment prefs' },
  { href: '/app/profile', icon: 'user', label: 'Profile' },
  { href: '/app/support', icon: 'headset', label: 'Support' },
  { href: '/app/reports/new', icon: 'flag', label: 'Report issue' },
  { href: '/app/admin', icon: 'lock', label: 'Admin', roles: ['admin'] },
]

interface Props {
  children: React.ReactNode
  role?: string
  displayName?: string
  xp?: number
  verificationStatus?: string
  adminPendingCount?: number
}

function getLevelInfo(xp: number) {
  if (xp < 100) return { level: 1, name: 'New Hustler', next: 100 }
  if (xp < 300) return { level: 2, name: 'Trusted Helper', next: 300 }
  if (xp < 600) return { level: 3, name: 'Local Pro', next: 600 }
  if (xp < 1000) return { level: 4, name: 'Verified Hustler', next: 1000 }
  return { level: 5, name: 'MORT Elite', next: 1000 }
}

export function AppShell({ children, role = 'none', displayName, xp = 0, verificationStatus, adminPendingCount }: Props) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const lvl = getLevelInfo(xp)
  const xpPct = Math.min(100, (xp / lvl.next) * 100)

  const visibleItems = navItems.filter(item => !item.roles || item.roles.includes(role))

  const sections: { label: string; items: NavItem[] }[] = [
    { label: 'Main', items: visibleItems.filter(i => ['Dashboard','Browse jobs','Applications','Active jobs','Saved jobs','Earnings','My reviews','Challenges','Team hustles'].includes(i.label)) },
    { label: 'Adult', items: visibleItems.filter(i => ['Adult home','Post a job','My jobs','Applicants','Assignments','Reviews'].includes(i.label)) },
    { label: 'Guardian', items: visibleItems.filter(i => ['Guardian', 'Payment authorization'].includes(i.label)) },
    { label: 'Account', items: visibleItems.filter(i => ['Notifications','Messages','Safety center','Identity verification','Payment prefs','Profile','Support','Report issue'].includes(i.label)) },
    { label: 'Admin', items: visibleItems.filter(i => ['Admin'].includes(i.label)) },
  ].filter(s => s.items.length > 0)

  return (
    <div className={`app-shell ${pathname === '/app/admin' ? 'admin-shell' : ''}`}>
      {/* Sidebar */}
      <aside id="app-sidebar" className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Link href="/" className="logo" onClick={() => setSidebarOpen(false)}>
            <Logomark size={28} />
            <span>MORT</span>
          </Link>
        </div>

        {displayName && (
          <div className="sidebar-user">
            <div className="sidebar-user-name">{displayName}</div>
            <div style={{ marginTop: 6 }}><RoleBadge role={role} /></div>
            <div className="sidebar-user-xp">
              <span>{xp} XP</span>
              <div className="sidebar-xp-bar">
                <div className="sidebar-xp-fill" style={{ width: `${xpPct}%` }} />
              </div>
              <span>{lvl.next} XP</span>
            </div>
          </div>
        )}

        <nav className="sidebar-nav">
          {sections.map(section => (
            <div key={section.label}>
              <div className="sidebar-section">{section.label}</div>
              {section.items.map(item => {
                const isActive = pathname === item.href || (item.href !== '/app' && pathname.startsWith(item.href))
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <span className="sidebar-link-icon"><Icon name={item.icon} /></span>
                    <span>{item.label}</span>
                    {(() => {
                      const badge = item.href === '/app/admin' ? adminPendingCount : item.badge
                      return badge ? <span className="sidebar-link-badge">{badge}</span> : null
                    })()}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <form action="/auth/signout" method="POST">
            <button className="btn ghost" style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}>
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <div className="app-main">
        <header className="app-topbar">
          <button
            className="btn ghost sm sidebar-toggle tooltip"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
            aria-expanded={sidebarOpen}
            aria-controls="app-sidebar"
            data-tooltip="Menu"
          >
            <Icon name="menu" />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link href="/app/safety" className="btn danger sm"><Icon name="alert" /> <span className="hide-mobile">Safety</span></Link>
            <Link href="/app/messages" className="btn ghost sm"><Icon name="message" /> <span className="hide-mobile">Messages</span></Link>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {verificationStatus && (
              <span className={`status ${verificationStatus === 'approved' ? 'green' : verificationStatus === 'pending' ? 'yellow' : 'muted'}`}>
                {verificationStatus}
              </span>
            )}
            <ThemeToggle />
            <Link href="/app/profile" className="btn ghost sm"><Icon name="user" /> {displayName || 'Profile'}</Link>
          </div>
        </header>

        <main id="main" className="app-content">
          {children}
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 49 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
