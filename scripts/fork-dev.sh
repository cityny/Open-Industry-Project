#!/usr/bin/env bash
# Start (or stop) the dev server the fork probes drive: vite on 127.0.0.1:5198, left running in the background.
#   scripts/fork-dev.sh          start it if it is not up
#   scripts/fork-dev.sh stop
cd "$(dirname "$0")/.."
if [ "${1:-}" = "stop" ]; then pkill -f "vite --port 5198" && echo stopped; exit 0; fi
if curl -s -o /dev/null http://127.0.0.1:5198/app/; then echo "already up"; exit 0; fi
nohup npx vite --port 5198 --strictPort --host 127.0.0.1 > /tmp/fork-dev.log 2>&1 &
for _ in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:5198/app/ && { echo up; exit 0; }; sleep 1; done
echo "did not start, see /tmp/fork-dev.log"; exit 1
