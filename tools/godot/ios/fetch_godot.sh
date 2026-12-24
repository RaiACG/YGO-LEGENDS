#!/bin/bash
# Downloads Godot for this Linux computer and its iOS libraries (release build only).
#   tools/godot/ios/fetch_godot.sh OUTPUT_FOLDER
# OUTPUT_FOLDER gets the program "godot" and lib/ with libgodot and MoltenVK for phones and simulators.
set -euo pipefail
version=4.7.2-stable
source=https://github.com/godotengine/godot/releases/download/$version/Godot_v$version
out=$(mkdir -p "$1" && cd "$1" && pwd)
work=$(mktemp -d)

curl -sfL "${source}_linux.x86_64.zip" -o "$work/godot.zip" &
curl -sfL "${source}_export_templates.tpz" -o "$work/templates.zip"
wait
unzip -p "$work/godot.zip" "Godot_v${version}_linux.x86_64" > "$out/godot"
chmod +x "$out/godot"
unzip -p "$work/templates.zip" templates/ios.zip > "$work/ios.zip"
unzip -qo "$work/ios.zip" 'libgodot.ios.release.xcframework/*.a' 'MoltenVK.xcframework/*.a' -d "$out/lib"
rm -r "$work"
