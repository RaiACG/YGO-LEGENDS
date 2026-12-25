#!/bin/bash
# Builds the iOS duel app (unsigned) from what fetch_godot.sh and pack_app.sh made. macOS with Xcode only.
#   tools/godot/ios/build_app.sh iphoneos|iphonesimulator LIBRARIES PACKED OUTPUT.app
# iPhone Duo gives an app its whole inner display only when it was built with the iOS 27.1 SDK or later.
set -euo pipefail
sdk=$1 libraries=$2 packed=$3 app=$4
here=$(cd "$(dirname "$0")" && pwd)
root=$here/../../..
work=$(mktemp -d)

slice=ios-arm64 target=arm64-apple-ios16.0
if [ "$sdk" = iphonesimulator ]; then
  slice=ios-arm64_x86_64-simulator
  target=$(uname -m)-apple-ios16.0-simulator
fi

mkdir -p "$app"
for part in DuelEngine PicturePicker MusicPicker; do
  xcrun --sdk "$sdk" clang++ -target "$target" -isysroot "$(xcrun --sdk "$sdk" --show-sdk-path)" \
    -std=c++17 -O2 -fobjc-arc -fmodules -fcxx-modules -c "$here/$part.mm" -o "$work/$part.o"
done
# swiftc links: Godot's start-up code is partly Swift.
xcrun --sdk "$sdk" swiftc -target "$target" "$work/DuelEngine.o" "$work/PicturePicker.o" "$work/MusicPicker.o" \
  "$libraries/libgodot.ios.release.xcframework/$slice/libgodot.a" \
  "$libraries/MoltenVK.xcframework/$slice/libMoltenVK.a" \
  -lc++ -framework WebKit -framework PhotosUI -framework Vision -framework AVFoundation -framework UniformTypeIdentifiers -Xlinker -dead_strip -o "$app/LegendsDuel"
cp "$packed/duel.pck" "$app/LegendsDuel.pck"
cp -R "$packed/web" "$app/web"

plist=$app/Info.plist
sdk_version=$(xcrun --sdk "$sdk" --show-sdk-version)
cp "$here/Info.plist" "$plist"
plutil -insert CFBundleShortVersionString -string "$(tr -d '[:space:]' < "$root/VERSION")" "$plist"
plutil -insert CFBundleVersion -string "${GITHUB_RUN_NUMBER:-1}" "$plist"
plutil -insert DTPlatformVersion -string "$sdk_version" "$plist"
plutil -insert DTSDKName -string "$sdk$sdk_version" "$plist"
icon() { sips -z "$1" "$1" "$root/android/res/drawable/icon.png" --out "$app/$2.png" > /dev/null; }
icon 120 AppIcon60x60@2x
icon 180 AppIcon60x60@3x
plutil -insert CFBundleIcons -json '{"CFBundlePrimaryIcon":{"CFBundleIconFiles":["AppIcon60x60"]}}' "$plist"
plutil -lint "$plist"
rm -r "$work"
