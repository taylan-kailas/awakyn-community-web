import type { HtmlTagDescriptor, Plugin } from "vite";

// This plugin was based on the following Stack Overflow answer
// https://stackoverflow.com/a/79671988/5709936

/**
 * Fonts needed for the first screen, fetched straight away instead of after the
 * stylesheet is read: the basic Latin file of the Awakyn font.
 *
 * The icon font (3.7 MB) is deliberately not here: the sign-in and invite
 * screens, where every first visit starts, show no icons. The service worker
 * downloads it in the background (vite.config.ts precache), so it is usually
 * ready by the time the app's icons appear.
 */
const PRELOADED_FONT_FILES = [/\/hanken-grotesk-latin-[^/]+\.woff2$/];

const FONT_URL_IN_CSS =
  /src:url\(['"]?(.+?\.woff2)['"]?\)\s+format\(\s*['"]woff2['"]\s*\)/g;

function isPreloaded(href: string): boolean {
  return PRELOADED_FONT_FILES.some((pattern) => pattern.test(href));
}

function preloadTag(href: string): HtmlTagDescriptor {
  return {
    injectTo: "head-prepend",
    tag: "link",
    attrs: {
      rel: "preload",
      as: "font",
      type: "font/woff2",
      href,
      crossorigin: true,
    },
  };
}

function preloadTagsIn(css: string): HtmlTagDescriptor[] {
  return [...css.matchAll(FONT_URL_IN_CSS)]
    .map((match) => match[1])
    .filter(isPreloaded)
    .map(preloadTag);
}

export function addFontPreload(): Plugin {
  return {
    name: "vite-add-font-preload",
    transformIndexHtml: {
      order: "post",
      handler: (_, ctx) => {
        if (ctx.bundle == null) {
          return [];
        }
        const tags: HtmlTagDescriptor[] = [];
        for (const [k, v] of Object.entries(ctx.bundle)) {
          if (
            v.type === "asset" &&
            typeof v.source === "string" &&
            k.endsWith(".css")
          ) {
            tags.push(...preloadTagsIn(v.source));
          }
        }
        return tags;
      },
    },
  };
}
