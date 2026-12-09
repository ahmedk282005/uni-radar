#!/usr/bin/env bash
# Publishes an APK as the newest GitHub release, so the download page (and every NFC sticker)
# serves it at once: the page links to releases/latest/download/uni-radar.apk.
#
#   bash scripts/release-android.sh <path/to/app.apk> "<what's new, one line>"
#
# Only the friends' APK goes here (channel `production`):
#   npx eas-cli@latest build --platform android --profile production
# The maintainer's phone runs a `preview` build instead, installed by hand, never released.
set -euo pipefail

apk="${1:?path to the APK}"
notes="${2:?one line about the changes}"

version=$(node -p 'require("./app.json").expo.version')
tag="v${version}"

# Every release has its own number and a tag vX.Y.Z on the commit it was built from
# (docs/DECISIONS.md, #112). Normally the tag was claimed before the builds started; this
# claims it for HEAD if not, and stops if the number already belongs to other code. So run it
# in the checkout the production APK was built from (e.g. `git checkout v1.2.0`).
node scripts/version.js tag HEAD

# A release under this tag means this APK went out already: stop before publishing twice.
if gh api "repos/{owner}/{repo}/releases/tags/${tag}" >/dev/null 2>&1; then
  echo "Release ${tag} already exists. A new APK needs a new number: run" >&2
  echo "\`node scripts/version.js bump minor\` (or patch), merge, build again from that commit." >&2
  exit 1
fi

# The asset name is what the page's link expects, whatever the build file was called.
tmp=$(mktemp -d)
cp "$apk" "$tmp/uni-radar.apk"

gh release create "$tag" "$tmp/uni-radar.apk" \
  --verify-tag \
  --title "Campus Radar ${version} for Android ($(date +%Y-%m-%d))" \
  --notes "$notes" \
  --latest
rm -r "$tmp"

echo "Released $tag. Sticker link serves it now."
