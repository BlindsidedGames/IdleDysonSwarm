#!/bin/bash
# Run on the signing Mac from the clean, pinned game checkout.
set -euo pipefail
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
stage=${1:?stage required}
sha=${2:?full source commit required}
[[ $(uname) == Darwin && $(git rev-parse HEAD) == "$sha" ]]
test -z "$(git status --porcelain)"
id=$(node -p "require('./hosts/native-release.json').defaultReleaseCandidateId")
version=$(node -p "require('./hosts/native-release.json').marketingVersion")
[[ $id =~ ^[0-9]{10}$ && $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
build=$(awk '/^CURRENT_PROJECT_VERSION/ {print $3}' hosts/capacitor/ios/release-version.xcconfig)
out="$HOME/Builds/ids-internal-$id"
mkdir -p "$out"
if [[ -e "$out/source" ]]; then
  test "$(cat "$out/source")" = "$sha"
else
  echo "$sha" > "$out/source"
fi
archive="$out/IDS.xcarchive"
steam="$HOME/Builds/steamcmd"
case "$stage" in
  check)
    test -f "$HOME/Library/Application Support/Blindsided Games/Idle Dyson Swarm/signing/idledysonswarm.keystore"
    for item in keystore-password key-password; do
      security find-generic-password -a idledysonswarm -s "com.blindsidedgames.idledysonswarm.android.$item" >/dev/null
    done
    xcodebuild -version
    test -x "$steam/scripts/steamcmd_saved.sh"
    test -s "$steam/scripts/.steam_user"
    for arch in win32-x64 linux-x64 darwin-universal; do
      test -s "hosts/electron/steam/runtime/$arch/ids_steam.node"
    done
    echo "IDS $version ($id / $build) $sha"
    ;;
  mobile)
    npm run data:check
    npm run release:local -- --release-id "$id"
    node scripts/check-steam-mobile-boundary.mjs dist-native
    test -z "$(git status --porcelain)"
    touch "$out/mobile.ready"
    ;;
  archive)
    test -f "$out/mobile.ready"
    test ! -e "$archive"
    xcodebuild -project hosts/capacitor/ios/App/App.xcodeproj -scheme App -configuration Release \
      -destination 'generic/platform=iOS' -archivePath "$archive" -allowProvisioningUpdates archive
    ;;
  testflight)
    test "${3:-}" = --internal
    plist="$archive/Products/Applications/App.app/Info.plist"
    test "$(plutil -extract CFBundleIdentifier raw "$plist")" = com.blindsidedgames.idledysonswarm
    test "$(plutil -extract CFBundleShortVersionString raw "$plist")" = "$version"
    test "$(plutil -extract CFBundleVersion raw "$plist")" = "$build"
    cat > "$out/upload.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>destination</key><string>upload</string>
<key>manageAppVersionAndBuildNumber</key><false/>
<key>method</key><string>app-store-connect</string>
<key>signingStyle</key><string>automatic</string>
<key>teamID</key><string>AVX7SUF8Y6</string>
<key>uploadSymbols</key><true/>
</dict></plist>
PLIST
    xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist "$out/upload.plist" \
      -exportPath "$out/export" -allowProvisioningUpdates
    ;;
  steam-pack)
    VITE_IDS_DESKTOP_DISTRIBUTION=steam npm run build:native
    for platform in windows linux macos; do
      node scripts/package-steam-platform.mjs "$platform"
    done
    test -z "$(git status --porcelain)"
    node "$(dirname "$0")/steam-depots.mjs" "$out" "$sha" "$id" "$version"
    ;;
  steam-status)
    log="$out/steam-status-$(date +%s).log"
    "$steam/scripts/steamcmd_saved.sh" +login "$(cat "$steam/scripts/.steam_user")" \
      +app_info_update 1 +app_info_print 4348570 +quit > "$log" 2>&1
    grep -A2 -E '"(public-beta|public)"$' "$log"
    if [[ -f "$out/output/app_build_4348570.log" ]]; then
      grep 'Successfully finished AppID' "$out/output/app_build_4348570.log" | tail -1
      for depot in 4348571 4348572 4348573; do
        grep 'New manifestID' "$out/output/depot_build_$depot.log" | tail -1
      done
    fi
    ;;
  steam-beta)
    test "${3:-}" = --internal
    node "$(dirname "$0")/steam-depots.mjs" "$out" "$sha" "$id" "$version" --verify
    "$steam/scripts/steamcmd_saved.sh" +login "$(cat "$steam/scripts/.steam_user")" +run_app_build "$out/app.vdf" +quit
    ;;
  *) echo 'Use check, mobile, archive, testflight, steam-pack, steam-status or steam-beta' >&2; exit 2 ;;
esac
