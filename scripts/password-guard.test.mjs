import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { requestPasswordGuard } from "../lib/password-guard.mjs";

test("missing public configuration fails closed without a request", async () => {
  let called = false;
  const result = await requestPasswordGuard({
    supabaseUrl: "",
    publishableKey: "",
    action: "signup",
    payload: {},
    fetchImpl: async () => { called = true; throw new Error("unexpected"); },
  });
  assert.deepEqual(result, { ok: false, code: "password_guard_unconfigured" });
  assert.equal(called, false);
});

test("signup sends the password only to the password-guard endpoint", async () => {
  let request;
  const result = await requestPasswordGuard({
    supabaseUrl: "https://project.supabase.co/",
    publishableKey: "sb_publishable_test",
    action: "signup",
    payload: {
      email: "teen@example.test",
      password: "StrongPassword!123",
      date_of_birth: "2011-04-18",
      role: "teen",
      redirect_to: "https://mortapp.org/auth/callback",
    },
    fetchImpl: async (url, init) => {
      request = { url: String(url), init };
      return new Response(JSON.stringify({
        ok: true,
        auth: { user: { id: "synthetic-user" }, session: null },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(request.url, "https://project.supabase.co/functions/v1/password-guard");
  assert.equal(request.init.method, "POST");
  assert.equal(request.init.headers.apikey, "sb_publishable_test");
  assert.equal(request.init.headers.Authorization, undefined);
  assert.equal(JSON.parse(request.init.body).action, "signup");
  assert.equal(JSON.parse(request.init.body).password, "StrongPassword!123");
  assert.equal(request.url.includes("StrongPassword"), false);
});

test("password update sends the authenticated user's bearer token", async () => {
  let request;
  const result = await requestPasswordGuard({
    supabaseUrl: "https://project.supabase.co",
    publishableKey: "sb_publishable_test",
    action: "update_password",
    payload: { password: "AnotherStrong!123" },
    accessToken: "synthetic-access-token",
    fetchImpl: async (url, init) => {
      request = { url: String(url), init };
      return new Response(JSON.stringify({ ok: true, auth: { user: { id: "u1" } } }), { status: 200 });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(request.init.headers.Authorization, "Bearer synthetic-access-token");
  assert.equal(JSON.parse(request.init.body).action, "update_password");
});

test("provider rejection is returned as a safe code without fallback", async () => {
  const result = await requestPasswordGuard({
    supabaseUrl: "https://project.supabase.co",
    publishableKey: "sb_publishable_test",
    action: "signup",
    payload: { email: "a@example.test", password: "weak" },
    fetchImpl: async () => new Response(JSON.stringify({
      ok: false,
      code: "leaked_password_check_unavailable",
    }), { status: 503 }),
  });
  assert.deepEqual(result, { ok: false, code: "leaked_password_check_unavailable" });
});

test("network and malformed-response failures fail closed", async () => {
  const network = await requestPasswordGuard({
    supabaseUrl: "https://project.supabase.co",
    publishableKey: "sb_publishable_test",
    action: "signup",
    payload: {},
    fetchImpl: async () => { throw new Error("network"); },
  });
  assert.deepEqual(network, { ok: false, code: "password_guard_unavailable" });

  const malformed = await requestPasswordGuard({
    supabaseUrl: "https://project.supabase.co",
    publishableKey: "sb_publishable_test",
    action: "signup",
    payload: {},
    fetchImpl: async () => new Response("not-json", { status: 200 }),
  });
  assert.deepEqual(malformed, { ok: false, code: "password_guard_unexpected_response" });
});

test("web signup and password updates use the server guard when enabled", () => {
  const source = readFileSync(new URL("../app/(auth)/actions.ts", import.meta.url), "utf8");
  assert.match(source, /MORT_PASSWORD_GUARD_ENABLED === 'true'/);
  assert.match(source, /action: 'signup'/);
  assert.match(source, /action: 'update_password'/);
  assert.match(source, /requestPasswordGuard\(/);
  assert.match(source, /if \(passwordGuardEnabled\(\)\)/);
});

test("caller cannot override the action in the request payload", async () => {
  let requestBody;
  const result = await requestPasswordGuard({
    supabaseUrl: "https://project.supabase.co",
    publishableKey: "sb_publishable_test",
    action: "signup",
    payload: { action: "update_password", email: "a@example.test", password: "StrongPassword!123" },
    fetchImpl: async (_url, init) => {
      requestBody = JSON.parse(init.body);
      return new Response(JSON.stringify({ ok: true, auth: { user: { id: "u1" } } }), { status: 200 });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(requestBody.action, "signup");
});
