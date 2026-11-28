/**
 * "Continue with Google" through Firebase project awakyn, the sign-in every
 * Awakyn app shares. Gives back a Google sign-in token for the gateway.
 *
 * Firebase is only downloaded on screens that show the Google button, not with
 * the app itself. The button calls `prepareGoogleSignIn` as soon as it appears,
 * so by the time someone presses it Firebase is loaded and set up, and Google's
 * window opens straight from the press (browsers block pop-ups opened later).
 */
import type { Auth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

// The person closed Google's window (or pressed twice): not an error, just "not now".
const CANCELLED_CODES = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];
const POPUP_BLOCKED_CODE = "auth/popup-blocked";
const NOT_SET_UP = "Google sign-in isn't set up for this app yet.";
const DID_NOT_FINISH = "Google sign-in didn't finish. Please try again.";
const COULD_NOT_LOAD = "Google sign-in couldn't load. Check your connection and try again.";

/**
 * Google's window is a pop-up on purpose: the full-page alternative signs in on
 * Firebase's own address, which Safari's privacy rules stop from handing the
 * result back to this site, so it would fail there.
 */
function popupBlockedMessage(): string {
  return `Your browser blocked Google's sign-in window. Allow pop-ups for ${window.location.hostname} and try again.`;
}

type GoogleSignIn = { auth: Auth; signInWithPopup: typeof signInWithPopup; provider: GoogleAuthProvider };

let loading: Promise<GoogleSignIn> | null = null;

async function loadGoogleSignIn(): Promise<GoogleSignIn> {
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  if (!config.apiKey || !config.projectId) throw new Error(NOT_SET_UP);
  const [{ initializeApp }, { getAuth, GoogleAuthProvider, signInWithPopup }] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
  ]).catch((error: unknown) => {
    console.error("Couldn't download Google sign-in:", error);
    throw new Error(COULD_NOT_LOAD);
  });
  // getAuth also gets Google's window ready ahead of time on Safari and phones,
  // which is what lets it open within the press there.
  const auth = getAuth(initializeApp(config));
  return { auth, signInWithPopup, provider: new GoogleAuthProvider() };
}

/** Starts downloading and setting up Google sign-in; safe to call many times. */
export function prepareGoogleSignIn(): Promise<GoogleSignIn> {
  loading ??= loadGoogleSignIn().catch((error: unknown) => {
    loading = null; // let the next press try the download again
    throw error;
  });
  return loading;
}

function errorCode(error: unknown): string {
  return (error as { code?: string })?.code ?? "";
}

/** Signs in with Google's pop-up: a token, or null if the person closed it. */
export async function signInWithGoogle(): Promise<string | null> {
  const { auth, signInWithPopup, provider } = await prepareGoogleSignIn();
  try {
    const { user } = await signInWithPopup(auth, provider);
    return await user.getIdToken();
  } catch (error) {
    if (CANCELLED_CODES.includes(errorCode(error))) return null;
    if (errorCode(error) === POPUP_BLOCKED_CODE) throw new Error(popupBlockedMessage());
    console.error("Google sign-in failed:", error);
    throw new Error(DID_NOT_FINISH);
  }
}
