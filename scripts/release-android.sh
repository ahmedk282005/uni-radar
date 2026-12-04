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

# The asset name is what the page's link expects, whatever the build file was called.
tmp=$(mktemp -d)
cp "$apk" "$tmp/uni-radar.apk"

gh release create "$tag" "$tmp/uni-radar.apk" \
  --title "Uni Radar ${version} for Android ($(date +%Y-%m-%d))" \
  --notes "$notes" \
  --latest
rm -r "$tmp"

echo "Released $tag. Sticker link serves it now."
