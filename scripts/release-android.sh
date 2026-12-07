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
tag="android-v${version}-$(date +%Y%m%d-%H%M)"

# Every friends' APK gets its own version number (docs/DECISIONS.md, #94). An existing release
# with this number means the APK was built without raising it, so it would show the same
# number as an older one: stop before anything is published.
released=$(gh api "repos/{owner}/{repo}/releases?per_page=100" --jq '.[].tag_name')
if grep -q "^android-v${version//./\\.}-" <<<"$released"; then
  echo "Version ${version} was already released. Raise \"version\" in app.json (PR to master)," >&2
  echo "build the APK again from that commit, then run this again." >&2
  exit 1
fi

# The asset name is what the page's link expects, whatever the build file was called.
tmp=$(mktemp -d)
cp "$apk" "$tmp/uni-radar.apk"

gh release create "$tag" "$tmp/uni-radar.apk" \
  --title "Uni Radar ${version} for Android ($(date +%Y-%m-%d))" \
  --notes "$notes" \
  --latest
rm -r "$tmp"

echo "Released $tag. Sticker link serves it now."
