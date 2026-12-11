#!/usr/bin/env bash
# Creates the lab test users (alice, bob) in the local Supabase. Safe to re-run.
source "$(dirname "$0")/env.sh"
for name in Alice Bob; do
  email="$(echo "$name" | tr '[:upper:]' '[:lower:]')@lab.test"
  curl -s -X POST "$API_URL/auth/v1/admin/users" \
    -H "apikey: $SECRET_KEY" -H "Authorization: Bearer $SECRET_KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"$email\",\"password\":\"labpassword123\",\"email_confirm\":true,\"user_metadata\":{\"display_name\":\"$name\"}}" \
    | grep -o '"email":"[^"]*"\|"msg":"[^"]*"' | head -1
done
