// Run with: node --test src/awakyn/calls/quickCall.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import type { CallRoom } from "../gateway.ts";
import { QUICK_CALL_COPY, makeQuickCallRoom } from "./quickCall.ts";

const ROOM: CallRoom = { id: "r1", name: "Call", code: "Ab12", createdAt: 0 };
const linkFor = (room: CallRoom) => `https://app/invite/${room.code}`;

test("the room is handed back as soon as its link is copied", async () => {
  const copied: string[] = [];
  const room = await makeQuickCallRoom({
    create: async () => ROOM,
    copy: async (link) => void copied.push(await link),
    remove: async () => assert.fail("a copied room is kept"),
    linkFor,
  });
  assert.equal(room, ROOM);
  assert.deepEqual(copied, ["https://app/invite/Ab12"]);
});

test("a room whose link couldn't be copied is deleted again", async () => {
  const removed: string[] = [];
  await assert.rejects(
    makeQuickCallRoom({
      create: async () => ROOM,
      copy: async () => {
        throw new DOMException("Document is not focused", "NotAllowedError");
      },
      remove: async (id) => void removed.push(id),
      linkFor,
    }),
    { message: QUICK_CALL_COPY.notCopied },
  );
  assert.deepEqual(removed, ["r1"]);
});

test("if the room can't be deleted either, it says the room is on the Call links page", async () => {
  await assert.rejects(
    makeQuickCallRoom({
      create: async () => ROOM,
      copy: async () => {
        throw new Error("copy refused");
      },
      remove: async () => {
        throw new Error("Couldn't reach the community. Try again in a moment.");
      },
      linkFor,
    }),
    { message: QUICK_CALL_COPY.notCopiedKept },
  );
  assert.match(QUICK_CALL_COPY.notCopiedKept, /Call links page/);
});

test("a room that couldn't be made says why", async () => {
  await assert.rejects(
    makeQuickCallRoom({
      create: async () => {
        throw new Error("Only Taylan can make call rooms.");
      },
      copy: async (link) => void (await link),
      remove: async () => assert.fail("nothing to remove"),
      linkFor,
    }),
    { message: "Only Taylan can make call rooms." },
  );
});
