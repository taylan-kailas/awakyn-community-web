/**
 * Links pasted in chat that point into the app (a channel, a message, a
 * community, an invite) open inside it instead of as outside links. The app
 * lives in a folder of the website (https://awakyn.one/community-app), so a
 * link only counts when it's under that folder.
 */

/** Stoat's own app addresses: in-app links too, but to another community. */
const STOAT_ORIGINS = [
  "https://stoat.chat",
  "https://beta.stoat.chat",
  "https://old.stoat.chat",
  "https://revolt.chat",
  "https://app.revolt.chat",
];

/** First part of the path of the app's pages that a chat link can open. */
const LINKABLE_SECTION = /^\/(i|app|home|pwa|dev|invite|bot|messages|server|channel)(\/|$)/;

export type AppLinkTarget = {
  /** The page inside the app, without the app's folder (e.g. /channel/C1). */
  path: string;
  /** False for Stoat's own app, which is a different community's server. */
  ownInstance: boolean;
};

/** The page within `appRoot` (the app's full address) that `link` opens, or null when it's outside the app. */
function pathInsideRoot(link: URL, appRoot: string): string | null {
  const root = new URL(appRoot);
  if (link.origin !== root.origin) return null;
  const folder = root.pathname.replace(/\/+$/, "");
  if (!folder) return link.pathname;
  if (link.pathname === folder) return "/";
  return link.pathname.startsWith(`${folder}/`) ? link.pathname.slice(folder.length) : null;
}

/** Where `link` leads inside the app, or null for an outside link. */
export function appLinkTarget(link: URL, appRoot: string): AppLinkTarget | null {
  const ownPath = pathInsideRoot(link, appRoot);
  if (ownPath !== null) return LINKABLE_SECTION.test(ownPath) ? { path: ownPath, ownInstance: true } : null;
  if (!STOAT_ORIGINS.includes(link.origin)) return null;
  return LINKABLE_SECTION.test(link.pathname) ? { path: link.pathname, ownInstance: false } : null;
}

/** The full address of an in-app page, naming the server when it's another community's (`remoteHost`). */
export function appHref(appRoot: string, path: string, remoteHost?: string): string {
  return `${appRoot}${remoteHost ? `/i/${remoteHost}` : ""}${path}`;
}
