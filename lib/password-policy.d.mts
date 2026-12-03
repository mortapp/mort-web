export type PasswordPolicyCode =
  | "password_required"
  | "password_too_short"
  | "password_too_long"
  | "password_invalid_characters"
  | "password_complexity_required"
  | "password_contains_email";

export type PasswordPolicyResult =
  | { ok: true }
  | { ok: false; code: PasswordPolicyCode };

export const MIN_PASSWORD_LENGTH: 12;
export const MAX_PASSWORD_UTF8_BYTES: 72;
export function evaluatePasswordPolicy(password: string, email?: string): PasswordPolicyResult;
