// Run with: node --test src/awakyn/calls/screenShareQualities.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { captureLimits, DEFAULT_SCREEN_SHARE_CHOICE, fitWithin, screenShareQualities } from "./screenShareQualities.ts";

const SERVER_LIMIT: [number, number] = [2560, 1440];
const MBPS = 1_000_000;

test("screen share starts sharp, not at 720p", () => {
  const sharp = screenShareQualities(SERVER_LIMIT)[DEFAULT_SCREEN_SHARE_CHOICE];
  assert.equal(sharp.resolution.height, 1440);
  assert.ok(sharp.encoding.maxBitrate >= 8 * MBPS);
});

test("the sharp choice keeps detail when bandwidth dips", () => {
  const sharp = screenShareQualities(SERVER_LIMIT).high;
  assert.equal(sharp.contentHint, "detail");
  assert.equal(sharp.degradationPreference, "maintain-resolution");
});

test("the smooth choice is at least 1080p", () => {
  assert.equal(screenShareQualities(SERVER_LIMIT).low.resolution.height, 1080);
});

test("sizes stay inside a smaller server limit, keeping their shape", () => {
  assert.deepEqual(fitWithin(2560, 1440, [1920, 1080]), { width: 1920, height: 1080 });
  assert.deepEqual(fitWithin(1920, 1080, [0, 0]), { width: 1920, height: 1080 });
});

test("a big screen is scaled down to the choice's size, never sent at 4K", () => {
  const cap = captureLimits(screenShareQualities(SERVER_LIMIT).high);
  assert.deepEqual(cap, { width: { max: 2560 }, height: { max: 1440 }, frameRate: { max: 30 } });
});

test("full size has no size cap beyond the server's", () => {
  const cap = captureLimits(screenShareQualities([0, 0]).text);
  assert.deepEqual(cap, { frameRate: { max: 5 } });
});
