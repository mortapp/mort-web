export const ROLE_HOME = {
  teen: '/app',
  adult: '/app/adult',
  guardian: '/app/guardian',
  admin: '/app/admin',
}

export function dashboardHomeForRole(role) {
  return ROLE_HOME[role] || '/app/onboarding'
}

export function requiredRolesForPath(pathname) {
  if (!pathname) return null
  if (pathname === '/app/teen' || pathname.startsWith('/app/teen/')) return ['teen']
  if (pathname === '/app/adult' || pathname.startsWith('/app/adult/')) return ['adult', 'admin']
  if (pathname === '/app/business' || pathname.startsWith('/app/business/')) return ['adult', 'admin']
  if (pathname === '/app/guardian' || pathname.startsWith('/app/guardian/')) return ['guardian', 'admin']
  if (pathname === '/app/admin' || pathname.startsWith('/app/admin/')) return ['admin']
  if (pathname === '/app/challenges' || pathname.startsWith('/app/challenges/')) return ['teen', 'admin']
  return null
}

export function isAppPath(pathname) {
  return pathname === '/app' || pathname.startsWith('/app/')
}

export function roleMayAccessPath(role, pathname) {
  const required = requiredRolesForPath(pathname)
  if (!required) return true
  return required.includes(role)
}
