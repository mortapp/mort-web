export type PasswordGuardAction = "signup" | "update_password";

export interface PasswordGuardAuth {
  user?: unknown;
  session?: {
    access_token?: string;
    refresh_token?: string;
  } | null;
}

export type PasswordGuardResult =
  | { ok: true; auth: PasswordGuardAuth | null }
  | { ok: false; code: string };

export function requestPasswordGuard(options: {
  supabaseUrl: string;
  publishableKey: string;
  action: PasswordGuardAction;
  payload: Record<string, unknown>;
  accessToken?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<PasswordGuardResult>;
