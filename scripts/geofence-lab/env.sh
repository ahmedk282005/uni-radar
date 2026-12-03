#!/usr/bin/env bash
# Shared settings for the geofence lab. Source it: `source scripts/geofence-lab/env.sh`.
# Uses the LOCAL Supabase stack (npm run db:start) — never the live project.
set -euo pipefail
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export ADB="$ANDROID_HOME/platform-tools/adb"
# Always the emulator, never a phone that happens to be plugged in.
export ANDROID_SERIAL="${LAB_SERIAL:-emulator-5554}"
export APP_ID="io.github.ahmedk282005.uniradar"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
export REPO_ROOT
eval "$(cd "$REPO_ROOT" && npx supabase status -o env 2>/dev/null | grep -E '^(API_URL|PUBLISHABLE_KEY|SECRET_KEY|DB_URL)=')"
export API_URL PUBLISHABLE_KEY SECRET_KEY DB_URL
# The emulator reaches the Mac's localhost as 10.0.2.2.
export EXPO_PUBLIC_SUPABASE_URL="http://10.0.2.2:54321"
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$PUBLISHABLE_KEY"
