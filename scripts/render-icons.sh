#!/usr/bin/env bash
# Renders the app icons from the SVG sources in assets/icon-source/ with headless Chrome (no
# extra dependency). Run after changing a source, then commit the PNGs. Icons are native
# assets: a change needs a new APK, not just an over-the-air update.
#
#   bash scripts/render-icons.sh
set -euo pipefail

chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
src="$(cd "$(dirname "$0")/.." && pwd)/assets/icon-source"
out="$(cd "$(dirname "$0")/.." && pwd)"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# render <svg> <size> <png>: square PNG, transparent where the SVG draws nothing. Always drawn
# at 1024 px and scaled down with macOS's sips: headless Chrome has a minimum window width, so
# small windows would crop the picture off-centre.
render() {
  "$chrome" --headless --disable-gpu --hide-scrollbars --default-background-color=00000000 \
    --window-size=1024,1024 --screenshot="$tmp/shot.png" "file://$src/$1" >/dev/null 2>&1
  if [ "$2" != 1024 ]; then
    sips -z "$2" "$2" "$tmp/shot.png" >/dev/null
  fi
  mv "$tmp/shot.png" "$3"
}

render icon.svg 1024 "$out/assets/images/icon.png"
render android-foreground.svg 512 "$out/assets/images/android-icon-foreground.png"
render android-monochrome.svg 432 "$out/assets/images/android-icon-monochrome.png"
render android-foreground.svg 512 "$out/assets/images/splash-icon.png"
render icon-rounded.svg 48 "$out/assets/images/favicon.png"
# The logo at the top of the confirm / reset emails (supabase/templates), served by GitHub Pages.
# Keep it there: emails already sent load it from that address.
render icon.svg 180 "$out/site/app-icon.png"
# Android's small notification icon (status bar): white on transparent, cropped close to the
# radar mark (the monochrome icon keeps the launcher's safe-zone padding, too small up there).
render android-monochrome.svg 1024 "$tmp/notification.png"
sips --cropToHeightWidth 645 645 "$tmp/notification.png" >/dev/null
sips -z 96 96 "$tmp/notification.png" >/dev/null
mv "$tmp/notification.png" "$out/assets/images/notification-icon.png"

echo "Icons rendered."
