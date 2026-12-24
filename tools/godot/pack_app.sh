#!/bin/bash
# Gathers what the iOS duel app is built from (tools/godot/ios/build_app.sh compiles it on a Mac). Linux or macOS; run
# tools/build_android.py --sync-only first.
#   GODOT=path/to/godot tools/godot/pack_app.sh OUTPUT_FOLDER
# OUTPUT_FOLDER gets duel.pck (the Godot project) and web/ (the rules engine's page).
set -euo pipefail
out=$(mkdir -p "$1" && cd "$1" && pwd)
root=$(cd "$(dirname "$0")/../.." && pwd)
client=$root/android/web

rm -rf "$out/web"
mkdir -p "$out/web"
cp -R "$client/src" "$client/vendor" "$out/web/"
cp "$client"/public/{content,all-cards,engine-data,scripts}.json "$out/web/"
cat > "$out/web/duel-link.html" << 'HTML'
<!doctype html>
<meta charset="utf-8" />
<script type="module" src="src/duel-link/app-page.js"></script>
HTML

"$GODOT" --headless --path "$root/android/godot" --import > /dev/null
"$GODOT" --headless --path "$root/android/godot" --export-pack iOS "$out/duel.pck"
