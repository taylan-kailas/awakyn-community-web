import type { Joined } from "./gateway.ts";

type Controller = { loginWithSession(session: Joined["session"]): void };
type GoogleSignIn = (idToken: string, code?: string) => Promise<Joined>;

/**
 * What Continue with Google does with Google's token: signs the person in
 * (making their account first when `code` is an invite they came with), then
 * waits for `then` (e.g. opening the room), so the button stays busy until
 * it's all done. A second token while one is in progress waits for the first
 * instead of signing in twice.
 */
export function googleSignInStep(
  googleSignIn: GoogleSignIn,
  controller: Controller,
  code?: string,
  then?: (joined: Joined) => Promise<void> | void,
) {
  let inProgress: Promise<void> | undefined;

  async function signIn(idToken: string) {
    const joined = await googleSignIn(idToken, code);
    controller.loginWithSession(joined.session);
    await then?.(joined);
  }

  return (idToken: string) => {
    inProgress ??= signIn(idToken).finally(() => {
      inProgress = undefined;
    });
    return inProgress;
  };
}
