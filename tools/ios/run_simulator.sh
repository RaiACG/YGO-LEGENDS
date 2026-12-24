#!/bin/bash
# Starts the simulator app on an iPhone Duo and an ordinary iPhone, prints its PROBE lines and saves screenshots.
#   tools/ios/run_simulator.sh Legends.app OUTPUT_FOLDER
# Fails when a device never reaches the main menu, a script error shows up or an added card has no picture.
set -euo pipefail
app=$1 out=$2
start_limit=240 # seconds to reach the main menu; CI simulators are slow
mkdir -p "$out"
xcrun simctl list devicetypes | grep iPhone | head -12
xcrun simctl help > "$out/simctl-help.txt" 2>&1 || true

# simctl lists the newest devices first.
newest_type() { xcrun simctl list devicetypes | grep -E "$1" | head -1 | sed -E 's/.*\((com\.apple[^)]*)\).*/\1/'; }

check() { # name, device type pattern
  local name=$1 type udid log=$out/$1.log waited=0
  type=$(newest_type "$2")
  [ -n "$type" ] || { echo "No simulator for $name"; return 1; }
  udid=$(xcrun simctl create "Legends $name" "$type")
  xcrun simctl bootstatus "$udid" -b > /dev/null
  xcrun simctl io "$udid" enumerate > "$out/$name-displays.txt" 2>&1 || true
  xcrun simctl install "$udid" "$app"
  xcrun simctl launch --console-pty "$udid" com.raiacg.ygolegends > "$log" 2>&1 &
  until grep -q '"title":true' "$log" || [ $waited -ge $start_limit ]; do sleep 5; waited=$((waited + 5)); done
  sleep 12 # the probe's next measurement also checks a token's picture
  # Display 1 is the only one, or the outer one of an iPhone Duo.
  xcrun simctl io "$udid" screenshot --display=1 "$out/$name.png" || true
  echo "== $name ($type), ${waited}s"
  grep PROBE "$log" | sort -u | tail -20 || true
  xcrun simctl shutdown "$udid"
  grep -q '"title":true' "$log" && grep -q 'PROBE card picture' "$log" && grep -q 'PROBE scan of a pool card 813' "$log" && grep -q 'PROBE token picture "data:' "$log" && ! grep -qE 'PROBE (error|rejection)' "$log"
}

failed=0
check duo 'iPhone Duo' || failed=1
check iphone 'iPhone 1[0-9] \(' || failed=1
exit $failed
