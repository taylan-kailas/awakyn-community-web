import type { CallRoom } from "../gateway.ts";

export const QUICK_CALL_COPY = {
  notCopied: "Couldn't copy the link, so the room wasn't kept. Please try again.",
  notCopiedKept: "Couldn't copy the link. The room is still on the Call links page, where you can copy its link or delete it.",
};

/**
 * Makes a call room and copies its link. The copy starts straight away, with
 * the link arriving later, because browsers refuse a copy made after a slow
 * wait. A room whose link couldn't be copied is deleted again; if even that
 * fails, the error says where the room is.
 */
export async function makeQuickCallRoom(steps: {
  create: () => Promise<CallRoom>;
  copy: (link: Promise<string>) => Promise<void>;
  remove: (id: string) => Promise<unknown>;
  linkFor: (room: CallRoom) => string;
}): Promise<CallRoom> {
  const room = steps.create();
  const [made, copy] = await Promise.allSettled([room, steps.copy(room.then(steps.linkFor))]);
  if (made.status === "rejected") throw made.reason;
  if (copy.status === "fulfilled") return made.value;

  console.error("Couldn't copy the call link:", copy.reason);
  try {
    await steps.remove(made.value.id);
  } catch (error) {
    console.error("Couldn't delete the call room whose link wasn't copied:", error);
    throw new Error(QUICK_CALL_COPY.notCopiedKept);
  }
  throw new Error(QUICK_CALL_COPY.notCopied);
}
