import { Match, Show, Switch } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useClientLifecycle } from "@revolt/client";
import { TransitionType } from "@revolt/client/Controller";
import { Navigate } from "@revolt/routing";
import { Button, Column } from "@revolt/ui";

import { useState } from "@revolt/state";
// Awakyn: our wordmark instead of Stoat's
import { BRAND } from "../../../../src/awakyn/brand";
import { Wordmark } from "../../../../src/awakyn/Wordmark";
import { GoogleButton } from "../../../../src/awakyn/GoogleButton";
import { signInWithToken } from "../../../../src/awakyn/signInWithToken";

/**
 * Flow for logging into an account
 */
export default function FlowHome() {
  const state = useState();
  const controller = useClientLifecycle();
  const { lifecycle, isLoggedIn, isError } = controller;

  return (
    <Switch
      fallback={
        <>
          <Show when={isLoggedIn()}>
            <Navigate href={state.layout.popNextPath() ?? "/app"} />
          </Show>

          <Column gap="xl">
            <Wordmark
              class={css({
                width: "60%",
                margin: "auto",
                fill: "var(--md-sys-color-on-surface)",
              })}
            />

            <Column>
              <b
                style={{
                  "font-weight": 800,
                  "font-size": "1.4em",
                  display: "flex",
                  "flex-direction": "column",
                  "align-items": "center",
                  "text-align": "center",
                }}
              >
                {/* Awakyn: our welcome instead of Stoat's pitch */}
                <span>{BRAND.landingTitle}</span>
              </b>
              <span style={{ "text-align": "center", opacity: "0.5" }}>
                {BRAND.landingBody}
              </span>
            </Column>

            {/* Awakyn: Google is the only way in */}
            <GoogleButton onToken={signInWithToken(controller)} />
          </Column>
        </>
      }
    >
      <Match when={isError()}>
        <Switch fallback={"an unknown error occurred"}>
          <Match when={lifecycle.permanentError === "InvalidSession"}>
            <h1>
              <Trans>You were logged out!</Trans>
            </h1>
          </Match>
        </Switch>

        <Button
          variant="filled"
          onPress={() =>
            lifecycle.transition({
              type: TransitionType.Dismiss,
            })
          }
        >
          <Trans>OK</Trans>
        </Button>
      </Match>
    </Switch>
  );
}
