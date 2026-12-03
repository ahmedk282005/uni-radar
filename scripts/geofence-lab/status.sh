#!/usr/bin/env bash
# What the local database says about the lab users, and the app's detection log on the emulator.
source "$(dirname "$0")/env.sh"
cd "$REPO_ROOT"
npx supabase db query "select p.display_name as name, pr.status, to_char(pr.status_since at time zone 'Europe/Berlin','HH24:MI:SS') as since, to_char(pr.updated_at at time zone 'Europe/Berlin','HH24:MI:SS') as updated from profiles p join presence pr on pr.user_id = p.id order by 1" -o json 2>/dev/null \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); [print(r) for r in d["rows"]]'
echo "app process: $("$ADB" shell pidof "$APP_ID" || echo 'not running')"
