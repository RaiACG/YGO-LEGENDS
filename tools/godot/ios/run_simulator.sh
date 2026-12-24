#!/bin/bash
# Starts the duel app in a simulator, where it plays by itself (--autoplay), and saves its log and screenshots.
#   tools/godot/ios/run_simulator.sh LegendsDuel.app OUTPUT_FOLDER
# Fails when the app does not get through a few of the duel's questions. Uses an iPhone Duo when there is one.
set -euo pipefail
app=$1 out=$2
bundle=com.raiacg.legendsduel
start_limit=240 # seconds; CI simulators are slow
wanted_answers=12
mkdir -p "$out"

type=$(xcrun simctl list devicetypes | grep -E 'iPhone (Duo|1[0-9])' | sort -r | grep -E 'Duo' || true)
[ -n "$type" ] || type=$(xcrun simctl list devicetypes | grep -E 'iPhone 1[0-9]' | head -1)
type=$(head -1 <<< "$type" | sed -E 's/.*\((com\.apple[^)]*)\).*/\1/')
udid=$(xcrun simctl create "Legends Duel" "$type")
xcrun simctl bootstatus "$udid" -b > /dev/null
xcrun simctl install "$udid" "$app"
xcrun simctl spawn "$udid" log stream --style compact --predicate 'process == "LegendsDuel"' > "$out/system.log" 2>&1 &
xcrun simctl launch --console-pty "$udid" $bundle -- --autoplay > "$out/app.log" 2>&1 &

answers() { cat "$out/app.log" "$out/system.log" | grep -c 'DUEL plays' || true; }
started=$SECONDS waited=0
until [ "$(answers)" -ge $wanted_answers ] || [ $waited -ge $start_limit ]; do
  sleep 5
  waited=$((SECONDS - started))
  xcrun simctl io "$udid" screenshot "$out/screen-$(printf %03d $waited).png" > /dev/null 2>&1 || true
done
echo "$type: $(answers) answers after ${waited}s"
cat "$out/app.log" | head -60
grep -hE 'DUEL|ERROR|error:' "$out/system.log" | head -40 || true
# The last picture, small, in the log itself: base64 between two marks.
last=$(ls "$out"/screen-*.png 2> /dev/null | tail -1 || true)
if [ -n "$last" ]; then
  sips -Z 700 -s format jpeg "$last" --out "$out/last.jpg" > /dev/null
  echo "PICTURE $(base64 < "$out/last.jpg" | tr -d '\n') END"
fi
cp ~/Library/Logs/DiagnosticReports/LegendsDuel* "$out/" 2> /dev/null || true
xcrun simctl shutdown "$udid"
[ "$(answers)" -ge $wanted_answers ]
