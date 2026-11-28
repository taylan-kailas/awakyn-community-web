// Run with: node --test src/awakyn/calls/callButton.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { showsCallButton } from "./callButton.ts";

const ROOM = "room-1";
const OTHER_ROOM = "room-2";

test("a chat with no call offers to start one", () => {
  assert.equal(showsCallButton({ isVoice: true, channelId: ROOM, inCallId: undefined }), true);
});

test("someone else already in the chat's call: you can still join it", () => {
  assert.equal(showsCallButton({ isVoice: true, channelId: ROOM, inCallId: undefined }), true);
});

test("after leaving a call others stayed in, you can join it again", () => {
  assert.equal(showsCallButton({ isVoice: true, channelId: ROOM, inCallId: undefined }), true);
});

test("while you're in another chat's call, you can switch to this one", () => {
  assert.equal(showsCallButton({ isVoice: true, channelId: ROOM, inCallId: OTHER_ROOM }), true);
});

test("no button while you're already in this chat's call", () => {
  assert.equal(showsCallButton({ isVoice: true, channelId: ROOM, inCallId: ROOM }), false);
});

test("no button in chats without calls", () => {
  assert.equal(showsCallButton({ isVoice: false, channelId: ROOM, inCallId: undefined }), false);
});
