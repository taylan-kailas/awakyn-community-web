const REFUSED = "NotAllowedError";
const COPY = {
  refused: "Your microphone is blocked, so others can't hear you. Allow it for this site in the browser, then turn the microphone on in the call.",
  other: "Couldn't turn your microphone on, so others can't hear you. Check it's connected, then turn it on in the call.",
};

/** What to tell someone whose microphone couldn't be used when they joined a call. */
export function microphoneProblem(error: unknown): string {
  return error instanceof Error && error.name === REFUSED ? COPY.refused : COPY.other;
}
