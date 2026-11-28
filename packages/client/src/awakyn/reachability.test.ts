// Run with: node --test src/awakyn/reachability.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { isUnreachable, offlineReason, withTimeout } from "./reachability.ts";

test("every browser's 'could not connect' error counts as offline", () => {
  assert.equal(isUnreachable(new TypeError("Failed to fetch")), true); // Chrome
  assert.equal(isUnreachable(new TypeError("NetworkError when attempting to fetch resource.")), true); // Firefox
  assert.equal(isUnreachable(new TypeError("Load failed")), true); // Safari / iPhone
});

test("a server that never answers counts as offline", () => {
  assert.equal(isUnreachable(new DOMException("timed out", "TimeoutError")), true);
});

test("other problems are not mistaken for offline", () => {
  assert.equal(isUnreachable(new Error("Unauthorized")), false);
  assert.equal(isUnreachable(undefined), false);
});

test("a slow step gives up with a timeout", async () => {
  const never = new Promise(() => {});
  await assert.rejects(withTimeout(never, 20), (e: unknown) => isUnreachable(e));
});

test("a quick step passes its answer through", async () => {
  assert.equal(await withTimeout(Promise.resolve(42), 1000), 42);
});

test("the PC answering while the community's server is down counts as offline, not as a crash", () => {
  // Stoat's API library throws the failed answer's text, e.g. the tunnel's "Bad Gateway".
  assert.equal(offlineReason("Bad Gateway"), "NotAnswering");
  assert.equal(offlineReason(""), "NotAnswering");
  // An answer that isn't the community's settings at all.
  assert.equal(offlineReason(new SyntaxError("Unexpected token '<'")), "NotAnswering");
});

test("no connection at all is told apart from a server that's down", () => {
  assert.equal(offlineReason(new TypeError("Failed to fetch")), "Unreachable");
  assert.equal(offlineReason(new DOMException("timed out", "TimeoutError")), "Unreachable");
});

test("problems in the app itself still show as errors", () => {
  assert.equal(offlineReason(new Error("Cannot read properties of undefined")), null);
});
