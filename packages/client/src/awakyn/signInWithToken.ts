import type { Joined } from "./gateway";
import { gateway } from "./gatewayClient";
import { googleSignInStep } from "./googleSignIn";

type Controller = { loginWithSession(session: Joined["session"]): void };

/** Continue with Google's sign-in step, through the app's gateway (see googleSignInStep). */
export function signInWithToken(controller: Controller, code?: string, then?: (joined: Joined) => Promise<void> | void) {
  return googleSignInStep(gateway.googleSignIn, controller, code, then);
}
