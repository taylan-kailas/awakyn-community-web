import { createSignal, Match, onCleanup, onMount, Switch } from "solid-js";

import { useClient, useClientLifecycle } from "@revolt/client";
import { useNavigate, useParams } from "@revolt/routing";
import { useState } from "@revolt/state";
import { Button, Column, TextField } from "@revolt/ui";

import { GatewayError, type InvitePreview, type JoinTarget, type StoatJoinAnswer } from "../gateway";
import { gateway } from "../gatewayClient";
import { GoogleButton } from "../GoogleButton";
import { Lotus } from "../Lotus";
import { signInWithToken } from "../signInWithToken";
import { waitUntil } from "../waitUntil";
import { destination, MAX_NAME_LENGTH, nextStep, type JoinStep } from "./joinFlow";
import { setPendingCall } from "./pendingCall";

const COPY = {
  askName: "What should we call you?",
  join: "Join",
  joining: "Joining…",
  linkOff: "This link has been switched off",
  keepAccount: "Keep your account with Google to join the community.",
  tryAgain: "Try again",
  trying: "Trying…",
  signInAgain: "Please sign in again.",
};
const LOTUS_SIZE = 64;
const NOT_SIGNED_IN = "NotSignedIn";
const LINK_OFF = "LinkOff";
// The room or community has to be known to the app before it can open; a
// fresh sign-in can take a moment to load. After this, open it anyway.
const ARRIVAL_WAIT_MS = 15_000;
const ARRIVAL_POLL_MS = 100;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Opening an invite link: a name for a call room, Google for the community. */
export function JoinPage() {
  const params = useParams();
  const navigate = useNavigate();
  const state = useState();
  const controller = useClientLifecycle();
  const client = useClient();
  const code = () => params.code as string;
  // Leaving the page stops any wait for the room, so nobody is pulled into it later.
  const leaving = new AbortController();
  onCleanup(() => leaving.abort());

  const [step, setStep] = createSignal<JoinStep | "Loading" | "Problem">("Loading");
  const [preview, setPreview] = createSignal<InvitePreview | null>(null);
  const [name, setName] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const [problem, setProblem] = createSignal<string>();

  const known = (target: JoinTarget) =>
    target.type === "Server" ? client().servers.has(target.serverId) : client().channels.has(target.channelId);

  async function arrive(target: JoinTarget) {
    const outcome = await waitUntil(() => known(target), {
      timeoutMs: ARRIVAL_WAIT_MS,
      pollMs: ARRIVAL_POLL_MS,
      signal: leaving.signal,
    });
    if (outcome === "cancelled") return;
    // Only a room the app has loaded can be joined; otherwise just open it.
    setPendingCall(target.type === "Group" && outcome === "arrived" ? target.channelId : undefined);
    navigate(destination(target), { replace: true });
  }

  // Stoat's answer on joining: the room (or community) and who's in it, so the app knows it at once.
  function remember(joined: StoatJoinAnswer) {
    for (const user of joined.users ?? []) client().users.getOrCreate(user._id, user as never);
    for (const channel of joined.channels ?? []) client().channels.getOrCreate(channel._id, channel as never);
    if (joined.channel) client().channels.getOrCreate(joined.channel._id, joined.channel as never);
    if (joined.server) client().servers.getOrCreate(joined.server._id, joined.server as never, true);
  }

  // A signed-in member (or a guest on a call link) joins through the gateway,
  // which also connects a new community member to everyone else.
  async function joinAsMember(token: string) {
    const { target, joined } = await gateway.join(token, code());
    if (joined) remember(joined);
    await arrive(target);
  }

  // Whether the signed-in person is a guest. A session the gateway no longer
  // accepts counts as signed out, so the link offers a fresh way in.
  async function whoIsHere(session: { token: string; userId: string } | undefined) {
    if (!session) return { signedIn: false, isGuest: false };
    try {
      const { userIds } = await gateway.guests(session.token);
      return { signedIn: true, isGuest: userIds.includes(session.userId) };
    } catch (error) {
      if (error instanceof GatewayError && error.code === NOT_SIGNED_IN) return { signedIn: false, isGuest: false };
      throw error;
    }
  }

  async function open() {
    const session = state.auth.getSession();
    const found = await gateway.preview(code()).catch((error) => {
      if (error instanceof GatewayError && error.code === LINK_OFF) return null;
      throw error;
    });
    setPreview(found);
    const here = await whoIsHere(session);
    if (leaving.signal.aborted) return;
    const next = nextStep({ ...here, preview: found });
    if (next === "JoinDirectly" && session) return await joinAsMember(session.token);
    setStep(next);
  }

  onMount(() =>
    open().catch((error) => {
      setProblem(message(error));
      setStep("Problem");
    }),
  );

  async function tryAgain() {
    if (busy()) return;
    setBusy(true);
    try {
      await open();
      setProblem(undefined);
    } catch (error) {
      setProblem(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function joinAsGuest(event?: Event) {
    event?.preventDefault();
    if (busy()) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const joined = await gateway.guestJoin(code(), name());
      controller.loginWithSession(joined.session);
      await arrive(joined.target!);
    } catch (error) {
      setProblem(message(error));
      setBusy(false);
    }
  }

  async function keepAccountThenJoin(idToken: string) {
    const session = state.auth.getSession();
    if (!session) throw new GatewayError(NOT_SIGNED_IN, COPY.signInAgain);
    await gateway.googleLink(idToken, session.token);
    await joinAsMember(session.token);
  }

  const googleJoin = signInWithToken(controller, code(), (joined) => (joined.target ? arrive(joined.target) : undefined));

  return (
    <Column gap="lg" style={{ "align-items": "center" }}>
      <Lotus size={LOTUS_SIZE} />
      <Switch>
        <Match when={step() === "LinkOff"}>
          <h1 style={{ margin: 0, "text-align": "center" }}>{COPY.linkOff}</h1>
        </Match>
        <Match when={step() === "Problem"}>
          <span role="status" style={{ "text-align": "center", color: "var(--md-sys-color-error)" }}>
            {problem()}
          </span>
          <Button isDisabled={busy()} onPress={tryAgain}>
            {busy() ? COPY.trying : COPY.tryAgain}
          </Button>
        </Match>
        <Match when={step() === "AskName"}>
          <h1 style={{ margin: 0, "text-align": "center" }}>{preview()?.name}</h1>
          <form onSubmit={joinAsGuest} style={{ width: "100%" }}>
            <Column>
              <TextField
                autofocus
                label={COPY.askName}
                maxlength={MAX_NAME_LENGTH}
                value={name()}
                onInput={(e: InputEvent) => setName((e.currentTarget as HTMLInputElement).value)}
              />
              <Button isDisabled={busy()} onPress={() => joinAsGuest()}>
                {busy() ? COPY.joining : COPY.join}
              </Button>
              <span role="status" style={{ "text-align": "center", color: "var(--md-sys-color-error)" }}>
                {problem()}
              </span>
            </Column>
          </form>
          <GoogleButton variant="tonal" onToken={googleJoin} />
        </Match>
        <Match when={step() === "GoogleOnly"}>
          <h1 style={{ margin: 0, "text-align": "center" }}>{preview()?.name}</h1>
          <GoogleButton onToken={googleJoin} />
        </Match>
        <Match when={step() === "KeepAccountFirst"}>
          <h1 style={{ margin: 0, "text-align": "center" }}>{preview()?.name}</h1>
          <span style={{ "text-align": "center" }}>{COPY.keepAccount}</span>
          <GoogleButton onToken={keepAccountThenJoin} />
        </Match>
      </Switch>
    </Column>
  );
}
