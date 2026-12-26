#!/usr/bin/env bash
# Serve the folder and drive the page in a headless browser; prints SELFTEST PASS or what failed.
# ./selftest.sh docs/screenshots also refreshes the screenshots.
# Browser: $CHROME if set, else chromium/chrome on PATH, else Playwright's cached headless shell.
set -uo pipefail
cd "$(dirname "$0")"
find_browser() {
  [ -n "${CHROME:-}" ] && { echo "$CHROME"; return; }
  for b in chromium chromium-browser google-chrome google-chrome-stable; do
    command -v "$b" >/dev/null && { command -v "$b"; return; }
  done
  ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | sort -V | tail -1
}
browser=$(find_browser)
[ -n "$browser" ] || { echo "SELFTEST FAIL: no headless browser (set CHROME=/path/to/chrome)"; exit 1; }
port=$(python3 -I -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
python3 -I -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null' EXIT
sleep 0.5
pids=()
for part in hold holdEverywhere stages resume admin hours layout extras limits autoclose; do
  node tests/run.mjs "$browser" "http://127.0.0.1:$port/index.html" "$part" "$@" & pids+=($!)
done
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
[ -z "${failed:-}" ] && echo "SELFTEST PASS" || { echo "SELFTEST FAIL"; exit 1; }
