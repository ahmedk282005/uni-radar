#!/usr/bin/env bash
# Builds the web version (for iPhones until the iOS app exists) into site/app, ready for
# GitHub Pages at https://ahmedk282005.github.io/uni-radar/app/. Used by .github/workflows/pages.yml.
#
# Needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (from .env locally,
# from the repository's Actions variables in CI). Both end up public in the page by design.
set -euo pipefail
cd "$(dirname "$0")/.."

out=site/app
rm -rf "$out"
UNI_RADAR_WEB_BASE_URL=/uni-radar/app npx expo export --platform web --output-dir "$out"

# Home-screen web app on iPhone: own icon and name, opens without Safari's address bar.
head_tags='<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Uni Radar"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="theme-color" content="#ffffff"><link rel="apple-touch-icon" href="/uni-radar/app-icon.png">'
python3 - "$out/index.html" "$head_tags" <<'PY'
import sys
path, tags = sys.argv[1], sys.argv[2]
html = open(path).read()
assert "</head>" in html
open(path, "w").write(html.replace("</head>", tags + "</head>", 1))
PY

# GitHub Pages answers unknown paths with the site's 404.html. A copy of the app makes links
# like /uni-radar/app/settings (and reloads on them) open the app, whose router takes over.
cp "$out/index.html" site/404.html

echo "Web version built into $out"
