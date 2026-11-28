// Run with: node --test src/awakyn/calls/screenCapture.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { firmCaptureSize } from "./screenCapture.ts";

test("a sharp share is captured at the size asked for, not squeezed to 640x480", () => {
  const asked = { width: { ideal: 2560 }, height: { ideal: 1440 }, frameRate: 30 };
  assert.deepEqual(firmCaptureSize(asked), {
    width: { ideal: 2560, max: 2560 },
    height: { ideal: 1440, max: 1440 },
    frameRate: { ideal: 30, max: 30 },
  });
});

test("a share with no size asked for keeps the screen's own size", () => {
  assert.deepEqual(firmCaptureSize({}), {});
});

test("anything else asked for is kept", () => {
  const asked = { displaySurface: "monitor", width: { ideal: 1920 } } as MediaTrackConstraints;
  assert.equal(firmCaptureSize(asked).displaySurface, "monitor");
});
