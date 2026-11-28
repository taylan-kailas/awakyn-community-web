import { createSignal, onMount, Show } from "solid-js";

import { Button, Column } from "@revolt/ui";

import { prepareGoogleSignIn, signInWithGoogle } from "./google";

const LABEL = "Continue with Google";

/**
 * Runs Google sign-in and hands the token to `onToken` (sign in, or keep a
 * guest's account), showing it's working and any problem in plain words.
 */
export function GoogleButton(props: { onToken: (idToken: string) => Promise<void>; variant?: "filled" | "tonal" }) {
  const [busy, setBusy] = createSignal(false);
  const [problem, setProblem] = createSignal<string>();

  // Ready before the press, so Google's window opens as part of it. A failure
  // here isn't shown yet: pressing tries again and shows the problem then.
  onMount(() => prepareGoogleSignIn().catch(() => undefined));

  async function signIn() {
    setBusy(true);
    setProblem(undefined);
    try {
      const token = await signInWithGoogle();
      if (token) await props.onToken(token);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Column style={{ width: "100%" }}>
      <Button variant={props.variant ?? "filled"} isDisabled={busy()} onPress={signIn}>
        {LABEL}
      </Button>
      <Show when={problem()}>
        <span role="status" style={{ "text-align": "center", color: "var(--md-sys-color-error)" }}>
          {problem()}
        </span>
      </Show>
    </Column>
  );
}
