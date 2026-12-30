export const ROLE_HOME: {
  teen: string
  adult: string
  guardian: string
  admin: string
}

export function dashboardHomeForRole(role: string | null | undefined): string
export function requiredRolesForPath(pathname: string): string[] | null
export function isAppPath(pathname: string): boolean
export function roleMayAccessPath(role: string | null | undefined, pathname: string): boolean
