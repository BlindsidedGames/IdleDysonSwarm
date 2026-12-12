#!/bin/bash
# Isolated, one-shot job in the release user's GUI Keychain session.
set -euo pipefail
umask 077
cd "$HOME/Projects/Idle Dyson Swarm"
out=$(cd "$(dirname "$0")" && pwd)
stage=${1:?stage}
sha=${2:?commit}
[[ $sha =~ ^[0-9a-f]{40}$ && $(git rev-parse HEAD) == "$sha" ]]
case "$stage" in
  check|mobile|archive|steam-pack|steam-status) test "$#" = 2 ;;
  testflight|steam-beta) test "${3:-}" = --internal ;;
  *) exit 2 ;;
esac
domain="gui/$(id -u)"
label="com.blindsidedgames.ids.$stage.$(date +%s)"
plist="$out/$label.plist"
log="$out/$label.log"
python3 - "$plist" "$label" "$log" "$PWD" "$out/internal-mac.sh" "$@" <<'PY'
import plistlib,sys
_,file,label,log,cwd,*args=sys.argv
with open(file,'xb') as f:
    plistlib.dump(dict(Label=label,ProgramArguments=['/bin/bash',*args],
        WorkingDirectory=cwd,StandardOutPath=log,StandardErrorPath=log,RunAtLoad=True),f)
PY
launchctl bootstrap "$domain" "$plist"
echo "$log"
while true; do
  info=$(launchctl print "$domain/$label")
  rc=$(echo "$info" | awk '/last exit code = [0-9]+/{print $NF;exit}')
  if [[ -n "$rc" ]]; then
    launchctl bootout "$domain/$label"
    echo "$stage exited $rc"
    exit "$rc"
  fi
  if echo "$info" | grep -q 'last terminating signal'; then exit 1; fi
  sleep 4
done
