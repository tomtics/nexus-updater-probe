#!/bin/zsh
# Double-click this file to run NEXUS//WORKS. No terminal knowledge needed:
# it finds Node, restarts any copy already running, starts the server, and opens
# Chrome on the mission control.
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/node/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"

if ! command -v node >/dev/null 2>&1; then
  echo
  echo "  Node.js is not installed on this Mac."
  echo "  Install the LTS macOS installer from nodejs.org, then double-click this file again."
  echo
  read -k1 "?  Press any key to close..."
  echo
  exit 1
fi

URL="http://localhost:3000"

# Already running? Stop that copy first, so this window always serves what is on
# disk now — a stale server would otherwise keep running the code you replaced.
if curl -fsS -o /dev/null --max-time 1 "$URL/api/company" 2>/dev/null; then
  echo "  NEXUS//WORKS is running — restarting it on the current files."
  for pid in $(lsof -nP -t -iTCP:3000 -sTCP:LISTEN 2>/dev/null); do
    kill "$pid" 2>/dev/null
  done
  for i in {1..24}; do
    curl -fsS -o /dev/null --max-time 1 "$URL/api/company" 2>/dev/null || break
    sleep 0.25
  done
  sleep 0.3
fi

echo "  Starting NEXUS//WORKS — $URL"
echo "  Leave this window open while you work. Ctrl+C stops the server."
echo
( sleep 2; open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL" ) &
node server/index.js
echo
echo "  Server stopped. You can close this window."
read -k1 "?  Press any key to close..."
