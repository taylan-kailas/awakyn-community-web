// Run with: node --test src/awakyn/appLinks.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { appHref, appLinkTarget } from "./appLinks.ts";

const APP = "https://awakyn.one/community-app";
const target = (href: string) => appLinkTarget(new URL(href), APP);

test("links to the app under its folder are in-app links", () => {
  assert.deepEqual(target(`${APP}/channel/C1`), { path: "/channel/C1", ownInstance: true });
  assert.deepEqual(target(`${APP}/server/S1/channel/C1/M1`), { path: "/server/S1/channel/C1/M1", ownInstance: true });
  assert.deepEqual(target(`${APP}/server/S1`), { path: "/server/S1", ownInstance: true });
  assert.deepEqual(target(`${APP}/invite/Ab12`), { path: "/invite/Ab12", ownInstance: true });
});

test("the rest of the website is not the app", () => {
  assert.equal(target("https://awakyn.one/community"), null);
  assert.equal(target("https://awakyn.one/channel/C1"), null);
  assert.equal(target("https://awakyn.one/community-appendix/channel/C1"), null);
  assert.equal(target(`${APP}/assets/logo.png`), null);
});

test("other sites are outside links", () => {
  assert.equal(target("https://example.com/community-app/channel/C1"), null);
});

test("Stoat's own app addresses still count, as another community", () => {
  assert.deepEqual(target("https://stoat.chat/app"), { path: "/app", ownInstance: false });
  assert.deepEqual(target("https://stoat.chat/server/S1/channel/C1"), { path: "/server/S1/channel/C1", ownInstance: false });
  assert.equal(target("https://stoat.chat/about"), null);
});

test("an app served from the site root works the same", () => {
  assert.deepEqual(appLinkTarget(new URL("http://localhost:4610/channel/C1"), "http://localhost:4610"), {
    path: "/channel/C1",
    ownInstance: true,
  });
});

test("in-app links open, and copy as, the app's own address", () => {
  assert.equal(appHref(APP, "/server/S1/channel/C1/M1"), `${APP}/server/S1/channel/C1/M1`);
  assert.equal(appHref(APP, "/channel/C1", "stoat.chat"), `${APP}/i/stoat.chat/channel/C1`);
  assert.equal(appHref("http://localhost:4610", "/invite/Ab12"), "http://localhost:4610/invite/Ab12");
});
