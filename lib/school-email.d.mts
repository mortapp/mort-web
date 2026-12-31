export declare const PERSONAL_EMAIL_DOMAINS: Set<string>
export declare const PERSONAL_EMAIL_ADULT_TRANSFER_NOTICE: string
export declare function extractEmailDomain(email: string | null | undefined): string | null
export declare function isSchoolEmail(email: string | null | undefined, extraAllowedDomains?: string[]): boolean
export declare function isPersonalEmail(email: string | null | undefined, extraAllowedDomains?: string[]): boolean
export declare function isTeenPath(pathname: string | null | undefined): boolean
export declare function isBusinessPath(pathname: string | null | undefined): boolean
export declare function rewriteNextForEmail(nextPath: string | null | undefined, email: string | null | undefined, extraAllowedDomains?: string[]): string
export declare function personalEmailTransferPath(input?: {
  email?: string | null
  profileRole?: string | null
  onboardingCompleted?: boolean
  accountStatus?: string | null
}): string | null
export declare function resolveEmailRolePolicy(input: {
  email: string | null | undefined
  requestedRole?: string | null
  profileRole?: string | null
  nextPath?: string | null
  extraAllowedDomains?: string[]
}): {
  isSchool: boolean
  isPersonal: boolean
  effectiveRole: string
  transferredToAdult: boolean
  effectiveNext: string
  notice: string | null
}
