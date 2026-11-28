import { createEffect, runWithOwner } from "solid-js";

import { RoomEvent } from "livekit-client";
import type { Channel } from "stoat.js";

import { useClient, useClientLifecycle } from "@revolt/client";
import { useVoice } from "@revolt/rtc";
import { useSnackbar } from "@revolt/ui";

import { microphoneProblem } from "./callProblems";
import { pendingCall, setPendingCall } from "./pendingCall";

const COPY = {
  callFailed: "Couldn't join the call. Press the call button to try again.",
};
// Long enough to read and act on; it can also be closed.
const MESSAGE_SHOWN_MS = 15_000;
const MICROPHONE = "audioinput";

/** Puts someone who arrived by call link straight into the call (after the browser's mic prompt). */
export function AutoJoinCall() {
  const client = useClient();
  const voice = useVoice();
  const snackbar = useSnackbar();
  const { lifecycle } = useClientLifecycle();

  const tell = (message: string) =>
    snackbar.show({ message, placement: "bottom", closeable: true, autoCloseDelay: MESSAGE_SHOWN_MS });

  function joinCall(channel: Channel) {
    const joining = voice.connect(channel);
    // The microphone is switched on once the call connects; a refusal arrives here, not from connect().
    voice.room()?.on(RoomEvent.MediaDevicesError, (error: Error, kind?: MediaDeviceKind) => {
      if (kind !== MICROPHONE) return;
      console.error("Couldn't use the microphone:", error);
      tell(microphoneProblem(error));
    });
    joining.catch((error) => {
      console.error("Couldn't join the call:", error);
      tell(COPY.callFailed);
    });
  }

  createEffect(() => {
    const id = pendingCall();
    if (!id || !lifecycle.loadedOnce()) return;
    const channel = client().channels.get(id);
    if (!channel) return;
    setPendingCall(undefined);
    // Joined as a button press would: the call builds live parts of its own
    // (who's in it), which must outlast this effect re-running.
    runWithOwner(null, () => joinCall(channel));
  });

  return null;
}
