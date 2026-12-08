#!/bin/sh
# Update the virus definitions once, start clamd, wait until it answers, keep the definitions fresh, then start the HTTP front.
set -e
freshclam --quiet || echo "freshclam failed; using the definitions already in the image"
clamd &
until echo PING | nc -w 1 127.0.0.1 3310 2>/dev/null | grep -q PONG; do sleep 2; done
freshclam -d --quiet &
exec node /app/server.mjs
