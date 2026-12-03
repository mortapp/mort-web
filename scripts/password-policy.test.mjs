import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePasswordPolicy } from "../lib/password-policy.mjs";

test("password policy enforces length, UTF-8 byte limit and complexity", () => {
  assert.deepEqual(evaluatePasswordPolicy("Short!1", "a@example.test"), {
    ok: false,
    code: "password_too_short",
  });
  assert.deepEqual(evaluatePasswordPolicy("A".repeat(70) + "é!1", ""), {
    ok: false,
    code: "password_too_long",
  });
  assert.deepEqual(evaluatePasswordPolicy("Abcdefghijkl1\n!", ""), {
    ok: false,
    code: "password_invalid_characters",
  });
  assert.deepEqual(evaluatePasswordPolicy("alllowercase123!", ""), {
    ok: false,
    code: "password_complexity_required",
  });
});

test("password policy rejects email and local-part inclusion", () => {
  assert.deepEqual(evaluatePasswordPolicy("Teen@example.test!123", "teen@example.test"), {
    ok: false,
    code: "password_contains_email",
  });
  assert.deepEqual(evaluatePasswordPolicy("teen!StrongPass123", "teen@example.test"), {
    ok: false,
    code: "password_contains_email",
  });
});

test("password policy accepts a strong unique password", () => {
  assert.deepEqual(evaluatePasswordPolicy("S!rongUniquePass2026", "teen@example.test"), { ok: true });
});
