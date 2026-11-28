/**
 * Stoat forced every screen capture down to 640x480 at 5 frames a second,
 * whatever quality was picked, so shares stayed blurry. This keeps the size
 * the chosen quality asks for (src/awakyn/calls/screenShareQualities.ts) and
 * makes it a ceiling too, so a bigger screen is scaled down, never up.
 */

const SIZE_KEYS = ["width", "height", "frameRate"] as const;

type Range = { ideal?: number; max?: number };

/** The asked-for value of a size setting: a plain number or its ideal. */
function askedValue(value: ConstrainDouble | undefined): number | undefined {
  if (typeof value === "number") return value;
  return (value as Range | undefined)?.ideal;
}

export function firmCaptureSize(asked: MediaTrackConstraints): MediaTrackConstraints {
  const firm: MediaTrackConstraints = { ...asked };
  for (const key of SIZE_KEYS) {
    const value = askedValue(asked[key]);
    if (value === undefined) continue;
    firm[key] = { ideal: value, max: value };
  }
  return firm;
}
