// Run with: node --test src/awakyn/googleSignIn.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Joined } from "./gateway.ts";
import { googleSignInStep } from "./googleSignIn.ts";

const JOINED: Joined = { session: { _id: "s", token: "t", user_id: "u" }, target: { type: "Group", channelId: "c" } };

test("signing in is only finished once the room has been opened", async () => {
  const order: string[] = [];
  let openRoom!: () => void;
  const step = googleSignInStep(
    async () => JOINED,
    { loginWithSession: () => order.push("signed in") },
    "code",
    () => new Promise<void>((done) => (openRoom = () => (order.push("room opened"), done()))),
  );
  let finished = false;
  const signingIn = step("google-token").then(() => (finished = true));
  await new Promise((done) => setTimeout(done, 5));
  assert.equal(finished, false, "still busy while waiting for the room");
  openRoom();
  await signingIn;
  assert.deepEqual(order, ["signed in", "room opened"]);
});

test("a second sign-in while one is running waits for the first instead of signing in twice", async () => {
  let calls = 0;
  let answer!: (joined: Joined) => void;
  const step = googleSignInStep(
    () => (calls++, new Promise<Joined>((done) => (answer = done))),
    { loginWithSession: () => {} },
  );
  const first = step("one");
  const second = step("two");
  answer(JOINED);
  await Promise.all([first, second]);
  assert.equal(calls, 1);
});

test("after a failed sign-in, trying again signs in afresh", async () => {
  let calls = 0;
  const step = googleSignInStep(
    async () => {
      calls++;
      if (calls === 1) throw new Error("You need an invite link to join.");
      return JOINED;
    },
    { loginWithSession: () => {} },
  );
  await assert.rejects(step("one"), { message: "You need an invite link to join." });
  await step("two");
  assert.equal(calls, 2);
});
