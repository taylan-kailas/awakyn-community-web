// Run with: node --test src/awakyn/waitUntil.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { waitUntil } from "./waitUntil.ts";

const POLL_MS = 5;

test("stops waiting as soon as the thing has arrived", async () => {
  let checks = 0;
  const outcome = await waitUntil(() => ++checks >= 3, { timeoutMs: 1000, pollMs: POLL_MS });
  assert.equal(outcome, "arrived");
  assert.equal(checks, 3);
});

test("gives up after the time limit", async () => {
  assert.equal(await waitUntil(() => false, { timeoutMs: 20, pollMs: POLL_MS }), "timedOut");
});

test("stops at once when the page is left, without checking again", async () => {
  const leaving = new AbortController();
  let checks = 0;
  const waiting = waitUntil(
    () => {
      checks++;
      return false;
    },
    { timeoutMs: 10_000, pollMs: POLL_MS, signal: leaving.signal },
  );
  await new Promise((done) => setTimeout(done, POLL_MS * 3));
  leaving.abort();
  const seen = checks;
  assert.equal(await waiting, "cancelled");
  await new Promise((done) => setTimeout(done, POLL_MS * 3));
  assert.equal(checks, seen);
});

test("a wait started after the page was left is cancelled straight away", async () => {
  const leaving = new AbortController();
  leaving.abort();
  assert.equal(await waitUntil(() => true, { timeoutMs: 1000, pollMs: POLL_MS, signal: leaving.signal }), "cancelled");
});
