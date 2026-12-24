#!/bin/bash
# Builds the iOS app (unsigned) around a finished web build. macOS with Xcode only.
#   tools/ios/build_app.sh iphoneos|iphonesimulator WEB_BUILD OUTPUT.app [swiftc flags]
# iPhone Duo gives an app its whole inner display only when it was built with the iOS 27.1 SDK or later;
# ALLOW_OLDER_SDK=1 builds without that.
set -euo pipefail
sdk=$1 web=$2 app=$3
shift 3
here=$(cd "$(dirname "$0")" && pwd)
root=$here/../..
minimum_sdk=27.1

sdk_version=$(xcrun --sdk "$sdk" --show-sdk-version)
if [ -z "${ALLOW_OLDER_SDK:-}" ] && [ "$(printf '%s\n' "$minimum_sdk" "$sdk_version" | sort -V | head -1)" != "$minimum_sdk" ]; then
  echo "This Xcode has the iOS $sdk_version SDK; iPhone Duo's full screen needs $minimum_sdk or later." >&2
  exit 1
fi
target=arm64-apple-ios16.0
[ "$sdk" = iphonesimulator ] && target+=-simulator

mkdir -p "$app"
sources=("$here/App.swift")
[ "$sdk" = iphonesimulator ] && sources+=("$here/Probe.swift")
xcrun --sdk "$sdk" swiftc -O -parse-as-library -swift-version 5 -target "$target" "$@" "${sources[@]}" -o "$app/Legends"
cp -R "$web" "$app/web"
cp "$here/keep-pictures.json" "$app/"

plist=$app/Info.plist
cp "$here/Info.plist" "$plist"
plutil -insert CFBundleShortVersionString -string "$(tr -d '[:space:]' < "$root/VERSION")" "$plist"
plutil -insert CFBundleVersion -string "${GITHUB_RUN_NUMBER:-1}" "$plist"
plutil -insert DTPlatformVersion -string "$sdk_version" "$plist"
plutil -insert DTSDKName -string "$sdk$sdk_version" "$plist"

# Home screen icons: iPhone 60 pt, iPad 76 and 83.5 pt.
icon() { sips -z "$1" "$1" "$root/android/res/drawable/icon.png" --out "$app/$2.png" > /dev/null; }
icon 120 AppIcon60x60@2x
icon 180 AppIcon60x60@3x
icon 152 AppIcon76x76@2x~ipad
icon 167 AppIcon83.5x83.5@2x~ipad
plutil -insert CFBundleIcons -json '{"CFBundlePrimaryIcon":{"CFBundleIconFiles":["AppIcon60x60"]}}' "$plist"
plutil -insert 'CFBundleIcons~ipad' -json \
  '{"CFBundlePrimaryIcon":{"CFBundleIconFiles":["AppIcon60x60","AppIcon76x76","AppIcon83.5x83.5"]}}' "$plist"
plutil -lint "$plist"
