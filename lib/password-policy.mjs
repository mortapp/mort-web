export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_UTF8_BYTES = 72;

export function evaluatePasswordPolicy(password, email = "") {
  if (typeof password !== "string" || password.length === 0) {
    return { ok: false, code: "password_required" };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, code: "password_too_short" };
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_UTF8_BYTES) {
    return { ok: false, code: "password_too_long" };
  }
  if (/[\u0000-\u001F\u007F]/u.test(password)) {
    return { ok: false, code: "password_invalid_characters" };
  }
  if (
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    return { ok: false, code: "password_complexity_required" };
  }

  const normalizedPassword = password.toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();
  const emailLocalPart = normalizedEmail.split("@")[0] || "";
  if (
    normalizedEmail.length > 0 && normalizedPassword.includes(normalizedEmail) ||
    emailLocalPart.length >= 3 && normalizedPassword.includes(emailLocalPart)
  ) {
    return { ok: false, code: "password_contains_email" };
  }

  return { ok: true };
}
