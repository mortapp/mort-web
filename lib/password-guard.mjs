export async function requestPasswordGuard({
  supabaseUrl,
  publishableKey,
  action,
  payload,
  accessToken,
  fetchImpl = fetch,
  timeoutMs = 10_000,
}) {
  if (!supabaseUrl || !publishableKey) {
    return { ok: false, code: "password_guard_unconfigured" };
  }

  let endpoint;
  try {
    endpoint = new URL("/functions/v1/password-guard", supabaseUrl).toString();
  } catch {
    return { ok: false, code: "password_guard_unconfigured" };
  }

  const headers = {
    apikey: publishableKey,
    "Content-Type": "application/json",
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ action, ...payload }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    let body;
    try {
      body = await response.json();
    } catch {
      return { ok: false, code: "password_guard_unexpected_response" };
    }

    if (!response.ok || body?.ok !== true) {
      return {
        ok: false,
        code: typeof body?.code === "string"
          ? body.code
          : "password_guard_request_failed",
      };
    }

    const auth = body.auth && typeof body.auth === "object"
      ? body.auth
      : null;
    return { ok: true, auth };
  } catch {
    return { ok: false, code: "password_guard_unavailable" };
  }
}
