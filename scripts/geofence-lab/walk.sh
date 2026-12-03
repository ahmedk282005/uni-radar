#!/usr/bin/env bash
# Moves the emulator's GPS along a straight line east of the campus centre, like a walk.
#   walk.sh out [step_seconds]   centre → 1.5 km east (leaves both circles)
#   walk.sh in  [step_seconds]   1.5 km east → centre (enters both circles)
#   walk.sh at <metres_east>     jump to one point and stay there
# Each step is 50 m; the default 15 s per step is about walking pace x3.
# The coordinates are the public campus centre from src/constants/campus.ts — nobody's position.
source "$(dirname "$0")/env.sh"
CENTER_LAT=53.4613
CENTER_LON=9.9692
# Metres per degree of longitude at this latitude.
M_PER_DEG_LON=66270

fix() {
  local metres=$1
  local lon
  lon=$(python3 -c "print(f'{$CENTER_LON + $metres / $M_PER_DEG_LON:.6f}')")
  "$ADB" emu geo fix "$lon" "$CENTER_LAT" >/dev/null
  echo "$(date +%H:%M:%S)  ${metres} m east of centre"
}

mode=${1:-out}
step=${2:-15}
case "$mode" in
  out) for m in $(seq 0 50 1500); do fix "$m"; sleep "$step"; done ;;
  in)  for m in $(seq 1500 -50 0); do fix "$m"; sleep "$step"; done ;;
  at)  fix "${2:?metres}" ;;
  *) echo "usage: walk.sh out|in [step_seconds] | at <metres>"; exit 1 ;;
esac
