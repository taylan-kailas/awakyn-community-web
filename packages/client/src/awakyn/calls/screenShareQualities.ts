/**
 * Awakyn's screen share choices. Stoat's started at 720p with "keep it moving"
 * hints, so text went soft as soon as bandwidth dipped. The default here is
 * sharp: high resolution, and the browser drops frames before it drops detail.
 */

export type ScreenShareChoice = "low" | "high" | "text";

export type ScreenShareQualitySpec = {
  name: ScreenShareChoice;
  fullName: string;
  resolution: { width: number; height: number; frameRate: number; aspectRatio?: number };
  contentHint: "detail" | "text" | "motion";
  degradationPreference: RTCDegradationPreference;
  encoding: { maxBitrate: number; maxFramerate: number };
};

/** The server's largest video size, [width, height]; 0 means no limit. */
export type VideoLimit = [number, number];

export const DEFAULT_SCREEN_SHARE_CHOICE: ScreenShareChoice = "high";

const MBPS = 1_000_000;
const SMOOTH = { width: 1920, height: 1080, frameRate: 30, bitrate: 6 * MBPS };
const SHARP = { width: 2560, height: 1440, frameRate: 30, bitrate: 10 * MBPS };
// Still slides and documents: the screen's own size, few frames, every one crisp.
const SOURCE = { frameRate: 5, bitrate: 8 * MBPS };

/** Fits a wanted size inside the server's limit, keeping its shape. */
export function fitWithin(width: number, height: number, [maxWidth, maxHeight]: VideoLimit) {
  const widthScale = maxWidth > 0 ? maxWidth / width : 1;
  const heightScale = maxHeight > 0 ? maxHeight / height : 1;
  const scale = Math.min(1, widthScale, heightScale);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function sourceResolution([maxWidth, maxHeight]: VideoLimit) {
  const bothLimited = maxWidth > 0 && maxHeight > 0;
  return {
    width: maxWidth,
    height: maxHeight,
    frameRate: SOURCE.frameRate,
    aspectRatio: bothLimited ? maxWidth / maxHeight : 0,
  };
}

/** Every screen share choice, sized to the server's limit. */
export function screenShareQualities(limit: VideoLimit): Record<ScreenShareChoice, ScreenShareQualitySpec> {
  const smooth = fitWithin(SMOOTH.width, SMOOTH.height, limit);
  const sharp = fitWithin(SHARP.width, SHARP.height, limit);
  return {
    high: {
      name: "high",
      fullName: `Sharp ${sharp.height}p`,
      resolution: { ...sharp, frameRate: SHARP.frameRate },
      contentHint: "detail",
      degradationPreference: "maintain-resolution",
      encoding: { maxBitrate: SHARP.bitrate, maxFramerate: SHARP.frameRate },
    },
    low: {
      name: "low",
      fullName: `Smooth ${smooth.height}p`,
      resolution: { ...smooth, frameRate: SMOOTH.frameRate },
      contentHint: "motion",
      degradationPreference: "maintain-framerate",
      encoding: { maxBitrate: SMOOTH.bitrate, maxFramerate: SMOOTH.frameRate },
    },
    text: {
      name: "text",
      fullName: `Full size, ${SOURCE.frameRate} FPS`,
      resolution: sourceResolution(limit),
      contentHint: "text",
      degradationPreference: "maintain-resolution",
      encoding: { maxBitrate: SOURCE.bitrate, maxFramerate: SOURCE.frameRate },
    },
  };
}

/**
 * Firm limits for the captured screen. The browser treats a requested size as
 * a wish and hands over a 4K screen whole, which at these data rates looks
 * softer than a clean 1440p; a maximum makes it scale down. A size of 0 means
 * no limit, so it's left out.
 */
export function captureLimits({ resolution }: {
  resolution: { width: number; height: number; frameRate?: number };
}): MediaTrackConstraints {
  const { width, height, frameRate } = resolution;
  return {
    ...(width > 0 && { width: { max: width } }),
    ...(height > 0 && { height: { max: height } }),
    ...(frameRate && { frameRate: { max: frameRate } }),
  };
}
