#!/usr/bin/env bash
# Builds the web app to be served under /community-app/ (Vercel output: out/).
# Needs AWAKYN_API_ORIGIN, e.g. https://awakyn-community.tailf659bc.ts.net, and
# the Google sign-in settings VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
# VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID (public values; the same as
# awakyn-website-v2's NEXT_PUBLIC_FIREBASE_* ones), and VITE_OWNER_USER_ID
# (server/config.env OWNER_USER_ID: who sees the Call links page).
set -euo pipefail

APP_PATH="community-app"
ORIGIN="${AWAKYN_API_ORIGIN:?Set AWAKYN_API_ORIGIN to the Stoat server address}"
ORIGIN="${ORIGIN%/}"
PNPM="${PNPM:-npx -y pnpm@11.3.0}"
for name in VITE_OWNER_USER_ID VITE_FIREBASE_API_KEY VITE_FIREBASE_AUTH_DOMAIN VITE_FIREBASE_PROJECT_ID VITE_FIREBASE_APP_ID; do
  [ -n "${!name:-}" ] || { echo "Set $name (Google sign-in settings) before building." >&2; exit 1; }
  export "$name"
done

cd "$(dirname "$0")/.."
$PNPM install --frozen-lockfile
$PNPM --filter stoat.js build
$PNPM --filter solid-livekit-components build
$PNPM --filter client exec node scripts/copyAssets.mjs
$PNPM --filter client exec panda codegen
$PNPM --filter client exec lingui extract
$PNPM --filter client exec lingui compile --typescript

export VITE_HOST="${ORIGIN#*://}"
export VITE_API_URL="$ORIGIN/api"
export VITE_DEV_WS_URL="${ORIGIN/#https:/wss:}/ws"
export VITE_DEV_MEDIA_URL="$ORIGIN/autumn"
export VITE_DEV_PROXY_URL="$ORIGIN/january"
export VITE_DEV_GIFBOX_URL="$ORIGIN/gifbox"
export BASE_PATH="/$APP_PATH/"
$PNPM --filter client exec vite build

rm -rf out
mkdir -p out
cp -r packages/client/dist "out/$APP_PATH"
# Hosting settings. Vercel serves real files first; every other path under the
# app opens the app, except under assets/, where a missing file is a plain 404
# (an old page asking for a file that's gone must not get the app instead).
# Built files have content-named addresses, so browsers keep them for a year;
# the page and the service worker are always re-checked so updates arrive.
# Camera, microphone and screen sharing stay allowed for calls. These headers
# reach visitors through awakyn.one's forwarding (awakyn-website-v2/next.config.ts
# passes the app's own headers through and adds none of its own here).
# "(/.*)?" rather than ":path*", which misses the bare "/$APP_PATH/" the site forwards to.
cat > out/vercel.json <<JSON
{
  "rewrites": [
    { "source": "/$APP_PATH(/(?!assets/).*)?", "destination": "/$APP_PATH/index.html" }
  ],
  "headers": [
    {
      "source": "/$APP_PATH(/.*)?",
      "headers": [
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Content-Security-Policy", "value": "frame-ancestors 'self'" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(self), microphone=(self), display-capture=(self)" },
        { "key": "Cache-Control", "value": "no-cache" }
      ]
    },
    {
      "source": "/$APP_PATH/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}
JSON
node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' out/vercel.json \
  || { echo "out/vercel.json isn't valid JSON." >&2; exit 1; }
echo "Built into out/$APP_PATH for $ORIGIN"
