// Run with: node --test src/awakyn/join/callProblems.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { microphoneProblem } from "./callProblems.ts";

test("a refused microphone says how to allow it", () => {
  const refused = new DOMException("Permission denied", "NotAllowedError");
  assert.match(microphoneProblem(refused), /blocked/);
  assert.match(microphoneProblem(refused), /can't hear you/);
});

test("a missing or busy microphone says so without the browser's wording", () => {
  const missing = new DOMException("Requested device not found", "NotFoundError");
  assert.doesNotMatch(microphoneProblem(missing), /Requested device/);
  assert.match(microphoneProblem(missing), /can't hear you/);
});
